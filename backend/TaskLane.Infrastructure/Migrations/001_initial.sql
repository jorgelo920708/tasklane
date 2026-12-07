CREATE TABLE users (
 id uuid PRIMARY KEY,
 name varchar(100) NOT NULL CHECK (length(trim(name)) > 0),
 email varchar(254) NOT NULL UNIQUE CHECK (email = lower(trim(email))),
 password_hash text NOT NULL
);
CREATE TABLE tasks (
 id uuid PRIMARY KEY,
 owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title varchar(200) NOT NULL CHECK (length(trim(title)) > 0),
 description varchar(2000),
 status varchar(16) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','inProgress','completed')),
 due_date date NOT NULL
);
CREATE INDEX tasks_owner_due_idx ON tasks(owner_id, due_date, id);
