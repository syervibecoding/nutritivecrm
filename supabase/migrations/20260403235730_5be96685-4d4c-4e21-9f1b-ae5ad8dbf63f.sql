
-- Create enum for payment status
CREATE TYPE public.payment_status AS ENUM ('pendente', 'pago', 'atrasado');

-- Add payment_status column to patients
ALTER TABLE public.patients
ADD COLUMN payment_status public.payment_status NOT NULL DEFAULT 'pendente';
