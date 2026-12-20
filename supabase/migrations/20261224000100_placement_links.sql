-- Defense in depth: a host card's link or sign-up button must be an https:// address.
-- The widget already refuses anything that isn't http(s); this keeps bad values out of the database too.
alter table public.host_placements
  add constraint host_placements_https_link
  check (cta_type = 'command' or cta_value ~ '^https://[^\s/]+\.[^\s]+$') not valid;
-- Existing rows are checked separately so a bad old row can't block the deploy; validate when clean:
--   alter table public.host_placements validate constraint host_placements_https_link;
