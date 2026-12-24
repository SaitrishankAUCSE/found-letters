create table if not exists users(
  id serial primary key, email text unique not null, pass text not null,
  pen text not null, emoji text not null default '🦊', created_at timestamptz default now());
create unique index if not exists users_pen_lower on users(lower(pen));
create table if not exists letters(
  id serial primary key, author int not null references users(id) on delete cascade,
  body text not null, tag text not null, claimer int references users(id) on delete set null,
  keep_author boolean default false, keep_claimer boolean default false,
  removed boolean default false, evergreen boolean default false, created_at timestamptz default now());
create index if not exists letters_open on letters(created_at desc) where claimer is null and not removed;
create table if not exists messages(
  id serial primary key, letter int not null references letters(id) on delete cascade,
  sender int not null references users(id) on delete cascade, body text not null, created_at timestamptz default now());
create table if not exists reports(
  letter int references letters(id) on delete cascade, reporter int references users(id) on delete cascade,
  primary key(letter,reporter));
alter table users add column if not exists verified boolean default false;
create table if not exists tokens(
  hash text primary key, kind text not null, user_id int not null references users(id) on delete cascade, expires timestamptz not null);
alter table users add column if not exists points int not null default 0;
alter table users add column if not exists gold int not null default 0;
alter table users add column if not exists awards jsonb not null default '{}'::jsonb;
alter table letters add column if not exists gold boolean not null default false;
alter table letters add column if not exists gold_until timestamptz;
create table if not exists friendships(
  requester int not null references users(id) on delete cascade, addressee int not null references users(id) on delete cascade,
  status text not null default 'pending', created_at timestamptz default now(), primary key(requester,addressee));
alter table users add column if not exists last_friend_req_day text;
alter table users add column if not exists onboarding jsonb;
create table if not exists chat_messages(
  id serial primary key, user_a int not null references users(id) on delete cascade,
  user_b int not null references users(id) on delete cascade,
  sender int not null references users(id) on delete cascade,
  body text not null, created_at timestamptz default now());
create index if not exists chat_messages_pair on chat_messages(user_a, user_b, created_at);
alter table users add column if not exists notify_prefs jsonb;
create table if not exists notifications(
  id serial primary key, recipient int not null references users(id) on delete cascade,
  actor int not null references users(id) on delete cascade,
  type text not null check (type in ('caught','reply','keep','kept','reaction')),
  letter int not null references letters(id) on delete cascade,
  created_at timestamptz default now(), read_at timestamptz,
  unique(recipient,letter,type));
create index if not exists notifications_recipient on notifications(recipient, created_at desc);
alter table users add column if not exists streak jsonb;
alter table letters add column if not exists prompt_day text;
alter table users add column if not exists safety jsonb;
alter table letters add column if not exists verified_only boolean not null default false;
alter table reports add column if not exists reason text;
alter table reports add column if not exists created_at timestamptz default now();
create table if not exists blocks(
  blocker int not null references users(id) on delete cascade,
  blocked int not null references users(id) on delete cascade,
  label text, created_at timestamptz default now(), primary key(blocker,blocked));
create table if not exists hides(
  user_id int not null references users(id) on delete cascade,
  letter int not null references letters(id) on delete cascade,
  created_at timestamptz default now(), primary key(user_id,letter));

-- Reactions: one row per person per letter; counts are aggregated from
-- real rows, never a forgeable counter. Writer sees counts only.
create table if not exists reactions(
  letter int not null references letters(id) on delete cascade,
  user_id int not null references users(id) on delete cascade,
  type text not null check (type in ('heart','moved','laughed','hug')),
  created_at timestamptz default now(), primary key(letter,user_id));
create index if not exists reactions_letter on reactions(letter);
-- Existing databases: widen the notification type check for reactions.
alter table notifications drop constraint if exists notifications_type_check;
alter table notifications add constraint notifications_type_check
  check (type in ('caught','reply','keep','kept','reaction'));
