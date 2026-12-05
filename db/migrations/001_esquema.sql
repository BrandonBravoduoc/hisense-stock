-- Esquema inicial de la app de stock y ventas Hisense

CREATE TABLE IF NOT EXISTS products (
  id         text PRIMARY KEY,
  modelo     text NOT NULL,
  cat        text NOT NULL DEFAULT 'tv' CHECK (cat IN ('tv','audio')),
  cod_corto  text,
  cod_largo  text,
  ficha      jsonb NOT NULL DEFAULT '{}'::jsonb,
  precio     integer NOT NULL DEFAULT 0 CHECK (precio >= 0),
  stock      integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  dev        integer NOT NULL DEFAULT 0 CHECK (dev >= 0),
  min        integer NOT NULL DEFAULT 2 CHECK (min >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sales (
  id          uuid PRIMARY KEY,
  fecha       date NOT NULL,
  product_id  text NOT NULL REFERENCES products(id),
  modelo      text NOT NULL,
  q           integer NOT NULL CHECK (q > 0),
  p           integer NOT NULL CHECK (p > 0),
  cup         boolean NOT NULL DEFAULT false,
  sub         integer NOT NULL,
  descu       integer NOT NULL DEFAULT 0,
  tot         integer NOT NULL,
  tipo        text NOT NULL CHECK (tipo IN ('Kiosco','Boleta','F12')),
  vend        text NOT NULL,
  late        boolean NOT NULL DEFAULT false,
  ded         integer NOT NULL DEFAULT 0,
  nota        text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  voided_at   timestamptz
);
CREATE INDEX IF NOT EXISTS sales_fecha_idx ON sales (fecha);

CREATE TABLE IF NOT EXISTS metas (
  mes   text PRIMARY KEY CHECK (mes ~ '^\d{4}-\d{2}$'),
  monto integer NOT NULL CHECK (monto > 0)
);

CREATE TABLE IF NOT EXISTS movements (
  id         bigserial PRIMARY KEY,
  at         timestamptz NOT NULL DEFAULT now(),
  product_id text NOT NULL REFERENCES products(id),
  d_stock    integer NOT NULL DEFAULT 0,
  d_dev      integer NOT NULL DEFAULT 0,
  nota       text
);

-- Operaciones ya aplicadas (idempotencia de la cola sin internet)
CREATE TABLE IF NOT EXISTS ops (
  id         uuid PRIMARY KEY,
  type       text NOT NULL,
  applied_at timestamptz NOT NULL DEFAULT now()
);
