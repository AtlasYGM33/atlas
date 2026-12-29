-- Archive access requests are private and retrievable only with a high-entropy receipt code.
-- Store a hash of the receipt code so a database read cannot expose valid lookup codes.
create table if not exists archive_requests (
  receipt_hash text primary key,
  institution text not null,
  email text not null,
  role text not null check (role in ('University', 'Newsroom', 'Library or archive', 'Legislature')),
  status text not null default 'received'
    check (status in ('received', 'reviewing', 'approved', 'declined')),
  submitted_at timestamptz not null default now()
);

create index if not exists archive_requests_submitted_at_idx
  on archive_requests (submitted_at desc);
