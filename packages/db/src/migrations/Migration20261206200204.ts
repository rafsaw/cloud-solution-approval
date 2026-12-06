import { Migration } from '@mikro-orm/migrations';

export class Migration20261206200204 extends Migration {

  override name = 'Migration20261206200204';

  override up(): void | Promise<void> {
    this.addSql(`create type "solution_stage" as enum ('poc', 'mvp', 'production');`);
    this.addSql(`create type "approval_status" as enum ('pending', 'approved', 'rejected');`);
    this.addSql(`create type "solution_element_kind" as enum ('cloud_component', 'repository', 'environment', 'team_role');`);
    this.addSql(`create table "vendor" ("id" uuid not null, "name" varchar(200) not null, "contact_email" varchar(320) not null, "created_at" timestamptz not null, primary key ("id"));`);
    this.addSql(`alter table "vendor" add constraint "vendor_name_unique" unique ("name");`);

    this.addSql(`create table "solution" ("id" uuid not null, "name" varchar(200) not null, "description" text null, "stage" "solution_stage" not null, "status" "approval_status" not null default 'pending', "vendor_id" uuid not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, primary key ("id"));`);
    this.addSql(`create index "solution_vendor_id_index" on "solution" ("vendor_id");`);

    this.addSql(`create table "solution_element" ("id" uuid not null, "solution_id" uuid not null, "kind" "solution_element_kind" not null, "name" varchar(200) not null, "version" varchar(50) null, "status" "approval_status" not null default 'pending', primary key ("id"));`);
    this.addSql(`create index "solution_element_solution_id_index" on "solution_element" ("solution_id");`);

    this.addSql(`alter table "solution" add constraint "solution_vendor_id_foreign" foreign key ("vendor_id") references "vendor" ("id");`);

    this.addSql(`alter table "solution_element" add constraint "solution_element_solution_id_foreign" foreign key ("solution_id") references "solution" ("id") on delete cascade;`);
  }

  override down(): void | Promise<void> {
    this.addSql(`alter table "solution" drop constraint "solution_vendor_id_foreign";`);
    this.addSql(`alter table "solution_element" drop constraint "solution_element_solution_id_foreign";`);

    this.addSql(`drop table if exists "vendor" cascade;`);
    this.addSql(`drop table if exists "solution" cascade;`);
    this.addSql(`drop table if exists "solution_element" cascade;`);

    this.addSql(`drop type "solution_stage";`);
    this.addSql(`drop type "approval_status";`);
    this.addSql(`drop type "solution_element_kind";`);
  }

}
