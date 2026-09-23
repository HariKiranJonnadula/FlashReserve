-- =============================================================================
-- FlashReserve: Production Supabase & PostgreSQL Schema Migration
-- Features:
-- 1. High-concurrency seat reservation & booking tables with optimistic versioning
-- 2. Stored procedure confirm_booking() utilizing SELECT ... FOR UPDATE row-level locks
-- 3. Automated 30-second hold reversion via pg_cron
-- 4. Supabase Realtime CDC replication publication on 'seats' table
-- 5. Row-Level Security (RLS) policies
-- =============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enable pg_cron for scheduled background hold cleanup (if available on cluster)
CREATE EXTENSION IF NOT EXISTS "pg_cron";

-- =============================================================================
-- 1. SEATS TABLE
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.seats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "row" VARCHAR(10) NOT NULL,
    "number" INT NOT NULL,
    price NUMERIC(10, 2) NOT NULL DEFAULT 1500.00,
    status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE', 'HELD', 'CONFIRMED')),
    held_by UUID,
    held_until TIMESTAMPTZ,
    version INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT unique_seat_row_number UNIQUE ("row", "number")
);

-- Indexing for fast catalog lookups & status scanning
CREATE INDEX IF NOT EXISTS idx_seats_status ON public.seats(status);
CREATE INDEX IF NOT EXISTS idx_seats_held_until ON public.seats(held_until) WHERE status = 'HELD';
CREATE INDEX IF NOT EXISTS idx_seats_held_by ON public.seats(held_by) WHERE held_by IS NOT NULL;

-- =============================================================================
-- 2. BOOKINGS TABLE (Immutable Confirmation Record)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seat_id UUID NOT NULL REFERENCES public.seats(id) ON DELETE RESTRICT,
    user_id UUID NOT NULL,
    amount NUMERIC(10, 2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'CONFIRMED' CHECK (status IN ('CONFIRMED', 'REFUNDED')),
    payment_reference VARCHAR(100) UNIQUE NOT NULL DEFAULT concat('PAY-', encode(gen_random_bytes(8), 'hex')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- Strict relational barrier: ZERO DOUBLE-BOOKINGS
    CONSTRAINT unique_seat_booking UNIQUE (seat_id)
);

CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON public.bookings(user_id);

-- =============================================================================
-- 3. ATOMIC CONFIRMATION STORED PROCEDURE (Row-Level Locking)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.confirm_booking(
    p_seat_id UUID,
    p_user_id UUID,
    p_amount NUMERIC
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_seat RECORD;
    v_booking_id UUID;
    v_payment_ref VARCHAR(100);
BEGIN
    -- Acquire exclusive row-level lock on the target seat
    SELECT id, status, held_by, held_until, price, version
    INTO v_seat
    FROM public.seats
    WHERE id = p_seat_id
    FOR UPDATE;

    -- 1. Validate seat exists
    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error_code', 'SEAT_NOT_FOUND',
            'message', 'The specified seat does not exist.'
        );
    END IF;

    -- 2. Validate seat is currently held
    IF v_seat.status = 'CONFIRMED' THEN
        RETURN jsonb_build_object(
            'success', false,
            'error_code', 'SEAT_ALREADY_BOOKED',
            'message', 'This seat is already permanently booked.'
        );
    END IF;

    IF v_seat.status != 'HELD' THEN
        RETURN jsonb_build_object(
            'success', false,
            'error_code', 'SEAT_NOT_HELD',
            'message', 'This seat is not currently held.'
        );
    END IF;

    -- 3. Validate hold ownership
    IF v_seat.held_by IS DISTINCT FROM p_user_id THEN
        RETURN jsonb_build_object(
            'success', false,
            'error_code', 'HOLD_NOT_OWNED',
            'message', 'This hold belongs to another user.'
        );
    END IF;

    -- 4. Validate hold has not expired
    IF v_seat.held_until IS NULL OR v_seat.held_until < now() THEN
        -- Revert seat back to AVAILABLE
        UPDATE public.seats
        SET status = 'AVAILABLE',
            held_by = NULL,
            held_until = NULL,
            version = version + 1,
            updated_at = now()
        WHERE id = p_seat_id;

        RETURN jsonb_build_object(
            'success', false,
            'error_code', 'HOLD_EXPIRED',
            'message', 'Your 10-minute hold on this seat has expired.'
        );
    END IF;

    -- 5. Atomic checkout transition: Update seat status to CONFIRMED
    UPDATE public.seats
    SET status = 'CONFIRMED',
        held_by = NULL,
        held_until = NULL,
        version = version + 1,
        updated_at = now()
    WHERE id = p_seat_id;

    -- 6. Insert immutable booking record
    v_payment_ref := concat('PAY-', upper(encode(gen_random_bytes(6), 'hex')));
    
    INSERT INTO public.bookings (seat_id, user_id, amount, status, payment_reference, created_at)
    VALUES (p_seat_id, p_user_id, COALESCE(p_amount, v_seat.price), 'CONFIRMED', v_payment_ref, now())
    RETURNING id INTO v_booking_id;

    RETURN jsonb_build_object(
        'success', true,
        'booking_id', v_booking_id,
        'payment_reference', v_payment_ref,
        'seat_id', p_seat_id,
        'amount', COALESCE(p_amount, v_seat.price),
        'message', 'Seat booking confirmed successfully.'
    );
END;
$$;

-- =============================================================================
-- 4. AUTOMATED HOLD CLEANUP (30-Second Sweep Function)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.revert_expired_holds()
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_reverted_count INT;
BEGIN
    UPDATE public.seats
    SET status = 'AVAILABLE',
        held_by = NULL,
        held_until = NULL,
        version = version + 1,
        updated_at = now()
    WHERE status = 'HELD'
      AND held_until < now();

    GET DIAGNOSTICS v_reverted_count = ROW_COUNT;
    RETURN v_reverted_count;
END;
$$;

-- Schedule job via pg_cron to run every minute / 30 seconds if extension enabled
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
        PERFORM cron.schedule(
            'revert-expired-holds-job',
            '30 seconds', -- Every 30 seconds
            'SELECT public.revert_expired_holds();'
        );
    END IF;
EXCEPTION WHEN OTHERS THEN
    -- In environments without pg_cron background daemon, the Node.js worker handles the sweep
    RAISE NOTICE 'pg_cron schedule skipped; application background worker handles sweeps.';
END;
$$;

-- =============================================================================
-- 5. SUPABASE REALTIME CDC REPLICATION
-- =============================================================================
-- Enables real-time WebSocket subscriptions on table 'seats'
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.seats;
    END IF;
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'supabase_realtime publication not configured; falling back to WebSocket server.';
END;
$$;

-- =============================================================================
-- 6. ROW-LEVEL SECURITY (RLS) POLICIES
-- =============================================================================
ALTER TABLE public.seats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

-- Allow public read access to seat catalog
CREATE POLICY "Public read access for seats" 
    ON public.seats FOR SELECT 
    USING (true);

-- Allow authenticated users to view their own bookings
CREATE POLICY "Users view their own bookings" 
    ON public.bookings FOR SELECT 
    USING (auth.uid() = user_id);

-- Allow service role / API gateway full access
CREATE POLICY "Service role full access on seats"
    ON public.seats FOR ALL
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Service role full access on bookings"
    ON public.bookings FOR ALL
    USING (true)
    WITH CHECK (true);
