-- Actualizar datos bancarios Naranja X en app_settings
UPDATE public.app_settings
SET
  bank_alias = 'Vegas.nrx',
  bank_cvu = '4530000800019104848300',
  bank_holder = 'Julian Andres Lopez Prato',
  updated_at = now()
WHERE id = 1;
