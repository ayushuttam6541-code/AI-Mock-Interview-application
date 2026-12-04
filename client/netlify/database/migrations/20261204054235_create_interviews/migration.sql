CREATE TABLE "interviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"role" text NOT NULL,
	"skills" jsonb NOT NULL,
	"difficulty" text DEFAULT 'Medium' NOT NULL,
	"question_count" integer NOT NULL,
	"questions" jsonb DEFAULT '[]' NOT NULL,
	"answers" jsonb DEFAULT '[]' NOT NULL,
	"status" text DEFAULT 'created' NOT NULL,
	"report" jsonb,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
