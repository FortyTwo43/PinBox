-- Track last viewed category and pagination offset per messaging connection
-- so /mas can seamlessly continue paginating after /ver.
ALTER TABLE public.messaging_connections
  ADD COLUMN IF NOT EXISTS last_viewed_category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS last_viewed_offset integer NOT NULL DEFAULT 0;
