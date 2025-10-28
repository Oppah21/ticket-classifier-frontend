/*
  # Support Ticket Classifier Database Schema

  ## Overview
  Complete database schema for a production-ready support ticket classification system with real-world applications.

  ## New Tables

  ### 1. `ticket_categories`
  Predefined categories for ticket classification:
  - `id` (uuid, primary key) - Unique category identifier
  - `name` (text) - Category name (e.g., "Technical", "Billing", "Feature Request")
  - `description` (text) - Detailed category description
  - `color` (text) - UI color code for visual distinction
  - `priority_weight` (integer) - Default priority weight (1-5)
  - `created_at` (timestamptz) - Record creation timestamp

  ### 2. `tickets`
  Main ticket records submitted by users:
  - `id` (uuid, primary key) - Unique ticket identifier
  - `ticket_number` (text, unique) - Human-readable ticket number (e.g., "TKT-001234")
  - `subject` (text) - Ticket subject/title
  - `description` (text) - Full ticket description
  - `customer_email` (text) - Submitter email
  - `customer_name` (text) - Submitter name
  - `status` (text) - Current status (open, in_progress, resolved, closed)
  - `priority` (text) - Priority level (low, medium, high, urgent)
  - `category_id` (uuid, foreign key) - Classified category
  - `confidence_score` (numeric) - AI classification confidence (0-100)
  - `classification_metadata` (jsonb) - Additional classification data
  - `created_at` (timestamptz) - Ticket creation time
  - `updated_at` (timestamptz) - Last update time
  - `resolved_at` (timestamptz, nullable) - Resolution timestamp

  ### 3. `ticket_tags`
  Tags for additional ticket categorization:
  - `id` (uuid, primary key) - Unique tag identifier
  - `name` (text, unique) - Tag name
  - `usage_count` (integer) - Number of times tag is used
  - `created_at` (timestamptz) - Record creation timestamp

  ### 4. `ticket_tag_relations`
  Many-to-many relationship between tickets and tags:
  - `ticket_id` (uuid, foreign key) - Reference to ticket
  - `tag_id` (uuid, foreign key) - Reference to tag
  - `created_at` (timestamptz) - Relationship creation time
  - Primary key on (ticket_id, tag_id)

  ### 5. `ticket_analytics`
  Aggregated analytics for reporting:
  - `id` (uuid, primary key) - Unique record identifier
  - `date` (date) - Analytics date
  - `category_id` (uuid, foreign key) - Category reference
  - `total_tickets` (integer) - Total tickets for the day
  - `avg_confidence` (numeric) - Average confidence score
  - `resolution_time_avg` (integer) - Average resolution time in minutes
  - `created_at` (timestamptz) - Record creation timestamp

  ## Security
  - Row Level Security (RLS) enabled on all tables
  - Public read access for ticket submission (anonymous users can create tickets)
  - Authenticated users can view and manage all tickets (support staff)

  ## Indexes
  - Performance indexes on frequently queried columns
  - Full-text search index on ticket subject and description
*/

-- Create ticket categories table
CREATE TABLE IF NOT EXISTS ticket_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  description text NOT NULL,
  color text NOT NULL DEFAULT '#3b82f6',
  priority_weight integer NOT NULL DEFAULT 3,
  created_at timestamptz DEFAULT now()
);

-- Create tickets table
CREATE TABLE IF NOT EXISTS tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number text UNIQUE NOT NULL,
  subject text NOT NULL,
  description text NOT NULL,
  customer_email text NOT NULL,
  customer_name text NOT NULL,
  status text NOT NULL DEFAULT 'open',
  priority text NOT NULL DEFAULT 'medium',
  category_id uuid REFERENCES ticket_categories(id),
  confidence_score numeric(5,2) DEFAULT 0,
  classification_metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  resolved_at timestamptz,
  CONSTRAINT valid_status CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  CONSTRAINT valid_priority CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  CONSTRAINT valid_confidence CHECK (confidence_score >= 0 AND confidence_score <= 100)
);

-- Create ticket tags table
CREATE TABLE IF NOT EXISTS ticket_tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  usage_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create ticket-tag relationship table
CREATE TABLE IF NOT EXISTS ticket_tag_relations (
  ticket_id uuid REFERENCES tickets(id) ON DELETE CASCADE,
  tag_id uuid REFERENCES ticket_tags(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  PRIMARY KEY (ticket_id, tag_id)
);

-- Create analytics table
CREATE TABLE IF NOT EXISTS ticket_analytics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date NOT NULL,
  category_id uuid REFERENCES ticket_categories(id),
  total_tickets integer DEFAULT 0,
  avg_confidence numeric(5,2) DEFAULT 0,
  resolution_time_avg integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  UNIQUE(date, category_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_priority ON tickets(priority);
CREATE INDEX IF NOT EXISTS idx_tickets_category ON tickets(category_id);
CREATE INDEX IF NOT EXISTS idx_tickets_created ON tickets(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tickets_customer_email ON tickets(customer_email);
CREATE INDEX IF NOT EXISTS idx_analytics_date ON ticket_analytics(date DESC);

-- Full-text search index
CREATE INDEX IF NOT EXISTS idx_tickets_search ON tickets USING gin(to_tsvector('english', subject || ' ' || description));

-- Enable Row Level Security
ALTER TABLE ticket_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_tag_relations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_analytics ENABLE ROW LEVEL SECURITY;

-- RLS Policies for ticket_categories
CREATE POLICY "Anyone can view categories"
  ON ticket_categories FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Only authenticated users can manage categories"
  ON ticket_categories FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- RLS Policies for tickets
CREATE POLICY "Anyone can view tickets"
  ON tickets FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can create tickets"
  ON tickets FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update tickets"
  ON tickets FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete tickets"
  ON tickets FOR DELETE
  TO authenticated
  USING (true);

-- RLS Policies for ticket_tags
CREATE POLICY "Anyone can view tags"
  ON ticket_tags FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Authenticated users can manage tags"
  ON ticket_tags FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- RLS Policies for ticket_tag_relations
CREATE POLICY "Anyone can view tag relations"
  ON ticket_tag_relations FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Authenticated users can manage tag relations"
  ON ticket_tag_relations FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- RLS Policies for ticket_analytics
CREATE POLICY "Anyone can view analytics"
  ON ticket_analytics FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Authenticated users can manage analytics"
  ON ticket_analytics FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Insert default categories
INSERT INTO ticket_categories (name, description, color, priority_weight) VALUES
  ('Technical Issue', 'Problems with product functionality, bugs, or technical errors', '#ef4444', 4),
  ('Billing & Payments', 'Questions about invoices, payments, refunds, or subscriptions', '#f59e0b', 3),
  ('Feature Request', 'Suggestions for new features or improvements', '#8b5cf6', 2),
  ('Account Management', 'Issues with login, password, profile, or account settings', '#3b82f6', 3),
  ('General Inquiry', 'General questions and information requests', '#10b981', 1),
  ('Bug Report', 'Detailed reports of software bugs and issues', '#dc2626', 5)
ON CONFLICT (name) DO NOTHING;

-- Function to auto-update ticket updated_at timestamp
CREATE OR REPLACE FUNCTION update_ticket_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update timestamps
DROP TRIGGER IF EXISTS update_tickets_timestamp ON tickets;
CREATE TRIGGER update_tickets_timestamp
  BEFORE UPDATE ON tickets
  FOR EACH ROW
  EXECUTE FUNCTION update_ticket_timestamp();

-- Function to generate unique ticket numbers
CREATE OR REPLACE FUNCTION generate_ticket_number()
RETURNS text AS $$
DECLARE
  new_number text;
  counter integer;
BEGIN
  SELECT COALESCE(MAX(CAST(SUBSTRING(ticket_number FROM 5) AS integer)), 0) + 1
  INTO counter
  FROM tickets;
  
  new_number := 'TKT-' || LPAD(counter::text, 6, '0');
  RETURN new_number;
END;
$$ LANGUAGE plpgsql;