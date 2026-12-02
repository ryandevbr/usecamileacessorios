-- Migration: Suporte nativo e opcional para modalidade de Aluguel (Rental)
-- Execute este script no SQL Editor do seu projeto Supabase.

ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS enable_rental BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS listing_type TEXT NOT NULL DEFAULT 'sale',
  ADD COLUMN IF NOT EXISTS rental_price NUMERIC(10, 2) NULL,
  ADD COLUMN IF NOT EXISTS rental_period TEXT NULL;
