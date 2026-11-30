CREATE TYPE public.app_role AS ENUM ('admin', 'property_manager', 'tenant');
CREATE TYPE public.payment_method AS ENUM ('cash', 'bank_transfer', 'upi', 'razorpay');
CREATE TYPE public.maintenance_status AS ENUM ('open', 'in_progress', 'resolved', 'cancelled');
CREATE TYPE public.agreement_status AS ENUM ('draft', 'active', 'expired', 'terminated');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  full_name text NOT NULL DEFAULT '',
  phone text,
  avatar_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (full_name, phone, avatar_path) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE INDEX user_roles_user_id_idx ON public.user_roles (user_id);

CREATE TABLE public.properties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  postal_code text,
  description text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.properties TO authenticated;
GRANT ALL ON public.properties TO service_role;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
CREATE INDEX properties_created_by_idx ON public.properties (created_by);

CREATE TABLE public.property_managers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (property_id, user_id)
);
GRANT SELECT, INSERT, DELETE ON public.property_managers TO authenticated;
GRANT ALL ON public.property_managers TO service_role;
ALTER TABLE public.property_managers ENABLE ROW LEVEL SECURITY;
CREATE INDEX property_managers_user_id_idx ON public.property_managers (user_id, property_id);

CREATE TABLE public.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  room_number text NOT NULL,
  floor text,
  area_sqft numeric(10,2) NOT NULL DEFAULT 0 CHECK (area_sqft >= 0),
  monthly_rent numeric(12,2) NOT NULL DEFAULT 0 CHECK (monthly_rent >= 0),
  security_deposit numeric(12,2) NOT NULL DEFAULT 0 CHECK (security_deposit >= 0),
  electricity_rate numeric(10,2) NOT NULL DEFAULT 8 CHECK (electricity_rate >= 0),
  initial_meter_reading numeric(12,3) NOT NULL DEFAULT 0 CHECK (initial_meter_reading >= 0),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (property_id, room_number),
  UNIQUE (id, property_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rooms TO authenticated;
GRANT ALL ON public.rooms TO service_role;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
CREATE INDEX rooms_property_id_idx ON public.rooms (property_id, room_number);

CREATE TABLE public.tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  room_id uuid NOT NULL,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  email text,
  phone text NOT NULL,
  identification_document_path text,
  move_in_date date NOT NULL DEFAULT CURRENT_DATE,
  move_out_date date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'moved_out')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (room_id, property_id) REFERENCES public.rooms(id, property_id) ON DELETE CASCADE,
  UNIQUE (id, property_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tenants TO authenticated;
GRANT ALL ON public.tenants TO service_role;
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
CREATE INDEX tenants_property_id_idx ON public.tenants (property_id, move_in_date DESC);
CREATE INDEX tenants_room_id_idx ON public.tenants (room_id);
CREATE INDEX tenants_user_id_idx ON public.tenants (user_id);
CREATE UNIQUE INDEX tenants_one_active_per_room_idx ON public.tenants (room_id) WHERE status = 'active' AND move_out_date IS NULL;

CREATE TABLE public.rental_agreements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  security_deposit numeric(12,2) NOT NULL DEFAULT 0 CHECK (security_deposit >= 0),
  status public.agreement_status NOT NULL DEFAULT 'active',
  document_path text,
  notes text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (tenant_id, property_id) REFERENCES public.tenants(id, property_id) ON DELETE CASCADE,
  CHECK (end_date >= start_date)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rental_agreements TO authenticated;
GRANT ALL ON public.rental_agreements TO service_role;
ALTER TABLE public.rental_agreements ENABLE ROW LEVEL SECURITY;
CREATE INDEX rental_agreements_property_id_idx ON public.rental_agreements (property_id, end_date);
CREATE INDEX rental_agreements_tenant_id_idx ON public.rental_agreements (tenant_id);

CREATE TABLE public.meter_readings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  room_id uuid NOT NULL,
  billing_month date NOT NULL,
  previous_reading numeric(12,3) NOT NULL DEFAULT 0 CHECK (previous_reading >= 0),
  current_reading numeric(12,3) NOT NULL CHECK (current_reading >= previous_reading),
  units_consumed numeric(12,3) GENERATED ALWAYS AS (current_reading - previous_reading) STORED,
  rate_per_unit numeric(10,2) NOT NULL CHECK (rate_per_unit >= 0),
  electricity_charges numeric(14,2) GENERATED ALWAYS AS ((current_reading - previous_reading) * rate_per_unit) STORED,
  recorded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (room_id, property_id) REFERENCES public.rooms(id, property_id) ON DELETE CASCADE,
  CHECK (EXTRACT(DAY FROM billing_month) = 1),
  UNIQUE (room_id, billing_month)
);
GRANT SELECT, INSERT ON public.meter_readings TO authenticated;
GRANT ALL ON public.meter_readings TO service_role;
ALTER TABLE public.meter_readings ENABLE ROW LEVEL SECURITY;
CREATE INDEX meter_readings_property_month_idx ON public.meter_readings (property_id, billing_month DESC);
CREATE INDEX meter_readings_room_month_idx ON public.meter_readings (room_id, billing_month DESC);

CREATE TABLE public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  room_id uuid NOT NULL,
  tenant_id uuid NOT NULL,
  billing_month date NOT NULL,
  due_date date NOT NULL,
  rent_amount numeric(12,2) NOT NULL CHECK (rent_amount >= 0),
  electricity_units numeric(12,3) NOT NULL DEFAULT 0 CHECK (electricity_units >= 0),
  electricity_rate numeric(10,2) NOT NULL DEFAULT 0 CHECK (electricity_rate >= 0),
  electricity_amount numeric(14,2) NOT NULL DEFAULT 0 CHECK (electricity_amount >= 0),
  total_amount numeric(14,2) GENERATED ALWAYS AS (rent_amount + electricity_amount) STORED,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (room_id, property_id) REFERENCES public.rooms(id, property_id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id, property_id) REFERENCES public.tenants(id, property_id) ON DELETE CASCADE,
  CHECK (EXTRACT(DAY FROM billing_month) = 1),
  UNIQUE (room_id, billing_month),
  UNIQUE (id, property_id)
);
GRANT SELECT ON public.invoices TO authenticated;
GRANT ALL ON public.invoices TO service_role;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
CREATE INDEX invoices_property_month_idx ON public.invoices (property_id, billing_month DESC);
CREATE INDEX invoices_tenant_id_idx ON public.invoices (tenant_id, billing_month DESC);
CREATE INDEX invoices_room_id_idx ON public.invoices (room_id, billing_month DESC);

CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  invoice_id uuid NOT NULL,
  tenant_id uuid NOT NULL,
  amount numeric(14,2) NOT NULL CHECK (amount > 0),
  payment_method public.payment_method NOT NULL,
  transaction_reference text,
  paid_at timestamptz NOT NULL DEFAULT now(),
  notes text,
  recorded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (invoice_id, property_id) REFERENCES public.invoices(id, property_id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id, property_id) REFERENCES public.tenants(id, property_id) ON DELETE CASCADE
);
GRANT SELECT, INSERT ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE INDEX payments_invoice_id_idx ON public.payments (invoice_id, paid_at DESC);
CREATE INDEX payments_tenant_id_idx ON public.payments (tenant_id, paid_at DESC);
CREATE INDEX payments_property_id_idx ON public.payments (property_id, paid_at DESC);

CREATE TABLE public.maintenance_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  room_id uuid,
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE SET NULL,
  submitted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  status public.maintenance_status NOT NULL DEFAULT 'open',
  requested_on date NOT NULL DEFAULT CURRENT_DATE,
  resolved_on date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (room_id, property_id) REFERENCES public.rooms(id, property_id) ON DELETE CASCADE
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.maintenance_requests TO authenticated;
GRANT ALL ON public.maintenance_requests TO service_role;
ALTER TABLE public.maintenance_requests ENABLE ROW LEVEL SECURITY;
CREATE INDEX maintenance_property_date_idx ON public.maintenance_requests (property_id, requested_on DESC);
CREATE INDEX maintenance_room_id_idx ON public.maintenance_requests (room_id);
CREATE INDEX maintenance_submitted_by_idx ON public.maintenance_requests (submitted_by);

CREATE TABLE public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  maintenance_request_id uuid REFERENCES public.maintenance_requests(id) ON DELETE SET NULL,
  description text NOT NULL,
  category text NOT NULL DEFAULT 'maintenance',
  amount numeric(14,2) NOT NULL CHECK (amount >= 0),
  incurred_on date NOT NULL DEFAULT CURRENT_DATE,
  recorded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.expenses TO authenticated;
GRANT ALL ON public.expenses TO service_role;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
CREATE INDEX expenses_property_date_idx ON public.expenses (property_id, incurred_on DESC);
CREATE INDEX expenses_maintenance_request_idx ON public.expenses (maintenance_request_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.can_manage_property(_property_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT (SELECT auth.uid()) IS NOT NULL AND (
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR EXISTS (
      SELECT 1 FROM public.property_managers pm
      WHERE pm.property_id = _property_id AND pm.user_id = (SELECT auth.uid())
    )
  );
$$;
REVOKE EXECUTE ON FUNCTION public.can_manage_property(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_property(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.can_access_property(_property_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.can_manage_property(_property_id)
    OR EXISTS (
      SELECT 1 FROM public.tenants t
      WHERE t.property_id = _property_id AND t.user_id = (SELECT auth.uid())
    );
$$;
REVOKE EXECUTE ON FUNCTION public.can_access_property(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_access_property(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.can_manage_document(_path text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT (SELECT auth.uid()) IS NOT NULL AND (
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR EXISTS (
      SELECT 1 FROM public.property_managers pm
      WHERE pm.property_id::text = split_part(_path, '/', 1)
        AND pm.user_id = (SELECT auth.uid())
    )
  );
$$;
REVOKE EXECUTE ON FUNCTION public.can_manage_document(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_document(text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.can_view_tenant_document(_path text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.tenants t
    WHERE t.id::text = split_part(_path, '/', 3)
      AND t.user_id = (SELECT auth.uid())
  );
$$;
REVOKE EXECUTE ON FUNCTION public.can_view_tenant_document(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_view_tenant_document(text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  initial_role public.app_role;
BEGIN
  PERFORM pg_advisory_xact_lock(74103, 1);
  INSERT INTO public.profiles (id, email, full_name, phone)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    NULLIF(NEW.raw_user_meta_data ->> 'phone', '')
  );
  IF EXISTS (SELECT 1 FROM public.user_roles) THEN
    initial_role := 'tenant'::public.app_role;
  ELSE
    initial_role := 'admin'::public.app_role;
  END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, initial_role);
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created_for_rental_app
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

CREATE OR REPLACE FUNCTION public.carry_forward_meter_reading()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  prior_reading numeric(12,3);
  opening_reading numeric(12,3);
BEGIN
  SELECT mr.current_reading INTO prior_reading
  FROM public.meter_readings mr
  WHERE mr.room_id = NEW.room_id AND mr.billing_month < NEW.billing_month
  ORDER BY mr.billing_month DESC
  LIMIT 1;
  IF FOUND THEN
    NEW.previous_reading := prior_reading;
  ELSE
    SELECT r.initial_meter_reading INTO opening_reading
    FROM public.rooms r WHERE r.id = NEW.room_id;
    NEW.previous_reading := COALESCE(opening_reading, 0);
  END IF;
  IF NEW.current_reading < NEW.previous_reading THEN
    RAISE EXCEPTION 'Current meter reading cannot be lower than the previous reading';
  END IF;
  IF TG_OP = 'INSERT' AND NEW.recorded_by IS NULL THEN
    NEW.recorded_by := (SELECT auth.uid());
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER meter_readings_carry_forward_before_insert
BEFORE INSERT ON public.meter_readings
FOR EACH ROW EXECUTE FUNCTION public.carry_forward_meter_reading();

CREATE OR REPLACE FUNCTION public.assign_user_role(_target_user uuid, _role public.app_role)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  admin_count integer;
  target_is_admin boolean;
BEGIN
  IF NOT public.has_role((SELECT auth.uid()), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Only an admin can change account access';
  END IF;
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _target_user AND role = 'admin'::public.app_role
  ) INTO target_is_admin;
  IF target_is_admin AND _role <> 'admin'::public.app_role THEN
    SELECT COUNT(*) INTO admin_count FROM public.user_roles WHERE role = 'admin'::public.app_role;
    IF admin_count <= 1 THEN
      RAISE EXCEPTION 'The last admin cannot be removed';
    END IF;
  END IF;
  DELETE FROM public.user_roles WHERE user_id = _target_user;
  INSERT INTO public.user_roles (user_id, role) VALUES (_target_user, _role);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.assign_user_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.assign_user_role(uuid, public.app_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.generate_monthly_invoices(_billing_month date)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  month_start date;
  inserted_count integer;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'Sign in is required';
  END IF;
  month_start := date_trunc('month', _billing_month)::date;
  INSERT INTO public.invoices (
    property_id, room_id, tenant_id, billing_month, due_date,
    rent_amount, electricity_units, electricity_rate, electricity_amount, created_by
  )
  SELECT
    t.property_id,
    t.room_id,
    t.id,
    month_start,
    month_start + 4,
    r.monthly_rent,
    COALESCE(mr.units_consumed, 0),
    COALESCE(mr.rate_per_unit, r.electricity_rate),
    COALESCE(mr.electricity_charges, 0),
    (SELECT auth.uid())
  FROM public.tenants t
  JOIN public.rooms r ON r.id = t.room_id AND r.property_id = t.property_id
  LEFT JOIN public.meter_readings mr ON mr.room_id = t.room_id AND mr.billing_month = month_start
  WHERE t.status = 'active'
    AND t.move_out_date IS NULL
    AND public.can_manage_property(t.property_id)
  ON CONFLICT (room_id, billing_month) DO NOTHING;
  GET DIAGNOSTICS inserted_count = ROW_COUNT;
  RETURN inserted_count;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.generate_monthly_invoices(date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.generate_monthly_invoices(date) TO authenticated, service_role;

CREATE POLICY profiles_read_own_or_admin ON public.profiles
FOR SELECT TO authenticated
USING (id = (SELECT auth.uid()) OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role));
CREATE POLICY profiles_update_own ON public.profiles
FOR UPDATE TO authenticated
USING (id = (SELECT auth.uid()))
WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY user_roles_read_own_or_admin ON public.user_roles
FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()) OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role));

CREATE POLICY properties_read_assigned_or_tenant ON public.properties
FOR SELECT TO authenticated
USING (public.can_access_property(id));
CREATE POLICY properties_insert_admin ON public.properties
FOR INSERT TO authenticated
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));
CREATE POLICY properties_update_managers ON public.properties
FOR UPDATE TO authenticated
USING (public.can_manage_property(id))
WITH CHECK (public.can_manage_property(id));
CREATE POLICY properties_delete_managers ON public.properties
FOR DELETE TO authenticated
USING (public.can_manage_property(id));

CREATE POLICY property_managers_read_self_or_admin ON public.property_managers
FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()) OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role));
CREATE POLICY property_managers_insert_admin ON public.property_managers
FOR INSERT TO authenticated
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));
CREATE POLICY property_managers_delete_admin ON public.property_managers
FOR DELETE TO authenticated
USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));

CREATE POLICY rooms_read_managers_or_current_tenant ON public.rooms
FOR SELECT TO authenticated
USING (
  public.can_manage_property(property_id)
  OR EXISTS (
    SELECT 1 FROM public.tenants t
    WHERE t.room_id = rooms.id AND t.user_id = (SELECT auth.uid())
  )
);
CREATE POLICY rooms_insert_managers ON public.rooms
FOR INSERT TO authenticated
WITH CHECK (public.can_manage_property(property_id));
CREATE POLICY rooms_update_managers ON public.rooms
FOR UPDATE TO authenticated
USING (public.can_manage_property(property_id))
WITH CHECK (public.can_manage_property(property_id));
CREATE POLICY rooms_delete_managers ON public.rooms
FOR DELETE TO authenticated
USING (public.can_manage_property(property_id));

CREATE POLICY tenants_read_owner_or_managers ON public.tenants
FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()) OR public.can_manage_property(property_id));
CREATE POLICY tenants_insert_managers ON public.tenants
FOR INSERT TO authenticated
WITH CHECK (public.can_manage_property(property_id));
CREATE POLICY tenants_update_managers ON public.tenants
FOR UPDATE TO authenticated
USING (public.can_manage_property(property_id))
WITH CHECK (public.can_manage_property(property_id));
CREATE POLICY tenants_delete_managers ON public.tenants
FOR DELETE TO authenticated
USING (public.can_manage_property(property_id));

CREATE POLICY rental_agreements_read_owner_or_managers ON public.rental_agreements
FOR SELECT TO authenticated
USING (
  public.can_manage_property(property_id)
  OR EXISTS (
    SELECT 1 FROM public.tenants t
    WHERE t.id = rental_agreements.tenant_id AND t.user_id = (SELECT auth.uid())
  )
);
CREATE POLICY rental_agreements_insert_managers ON public.rental_agreements
FOR INSERT TO authenticated
WITH CHECK (public.can_manage_property(property_id));
CREATE POLICY rental_agreements_update_managers ON public.rental_agreements
FOR UPDATE TO authenticated
USING (public.can_manage_property(property_id))
WITH CHECK (public.can_manage_property(property_id));
CREATE POLICY rental_agreements_delete_managers ON public.rental_agreements
FOR DELETE TO authenticated
USING (public.can_manage_property(property_id));

CREATE POLICY meter_readings_read_owner_or_managers ON public.meter_readings
FOR SELECT TO authenticated
USING (
  public.can_manage_property(property_id)
  OR EXISTS (
    SELECT 1 FROM public.tenants t
    WHERE t.room_id = meter_readings.room_id AND t.user_id = (SELECT auth.uid())
  )
);
CREATE POLICY meter_readings_insert_managers ON public.meter_readings
FOR INSERT TO authenticated
WITH CHECK (public.can_manage_property(property_id));

CREATE POLICY invoices_read_owner_or_managers ON public.invoices
FOR SELECT TO authenticated
USING (
  public.can_manage_property(property_id)
  OR EXISTS (
    SELECT 1 FROM public.tenants t
    WHERE t.id = invoices.tenant_id AND t.user_id = (SELECT auth.uid())
  )
);

CREATE POLICY payments_read_owner_or_managers ON public.payments
FOR SELECT TO authenticated
USING (
  public.can_manage_property(property_id)
  OR EXISTS (
    SELECT 1 FROM public.tenants t
    WHERE t.id = payments.tenant_id AND t.user_id = (SELECT auth.uid())
  )
);
CREATE POLICY payments_insert_managers ON public.payments
FOR INSERT TO authenticated
WITH CHECK (
  public.can_manage_property(property_id)
  AND recorded_by = (SELECT auth.uid())
);

CREATE POLICY maintenance_requests_read_requester_or_managers ON public.maintenance_requests
FOR SELECT TO authenticated
USING (submitted_by = (SELECT auth.uid()) OR public.can_manage_property(property_id));
CREATE POLICY maintenance_requests_insert_tenant_or_managers ON public.maintenance_requests
FOR INSERT TO authenticated
WITH CHECK (
  submitted_by = (SELECT auth.uid())
  AND (
    public.can_manage_property(property_id)
    OR EXISTS (
      SELECT 1 FROM public.tenants t
      WHERE t.id = maintenance_requests.tenant_id
        AND t.property_id = maintenance_requests.property_id
        AND t.user_id = (SELECT auth.uid())
    )
  )
);
CREATE POLICY maintenance_requests_update_managers ON public.maintenance_requests
FOR UPDATE TO authenticated
USING (public.can_manage_property(property_id))
WITH CHECK (public.can_manage_property(property_id));
CREATE POLICY maintenance_requests_delete_managers ON public.maintenance_requests
FOR DELETE TO authenticated
USING (public.can_manage_property(property_id));

CREATE POLICY expenses_read_managers ON public.expenses
FOR SELECT TO authenticated
USING (public.can_manage_property(property_id));
CREATE POLICY expenses_insert_managers ON public.expenses
FOR INSERT TO authenticated
WITH CHECK (public.can_manage_property(property_id));
CREATE POLICY expenses_update_managers ON public.expenses
FOR UPDATE TO authenticated
USING (public.can_manage_property(property_id))
WITH CHECK (public.can_manage_property(property_id));
CREATE POLICY expenses_delete_managers ON public.expenses
FOR DELETE TO authenticated
USING (public.can_manage_property(property_id));

CREATE POLICY rental_documents_read_manager_or_tenant ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'rental-documents'
  AND (public.can_manage_document(name) OR public.can_view_tenant_document(name))
);
CREATE POLICY rental_documents_insert_managers ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'rental-documents' AND public.can_manage_document(name));
CREATE POLICY rental_documents_update_managers ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'rental-documents' AND public.can_manage_document(name))
WITH CHECK (bucket_id = 'rental-documents' AND public.can_manage_document(name));
CREATE POLICY rental_documents_delete_managers ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'rental-documents' AND public.can_manage_document(name));