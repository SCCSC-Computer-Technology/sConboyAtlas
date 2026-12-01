# Atlas TaskFlow

## What is it?

Atlas TaskFlow is a course project that will show the workflow for creating a cloud based application fully.

This project will include working with
- SSMS
- Visual Studio
- Azure
- Github
- ASP.Net Core
- Relational Databases
- Object Oriented Programming

## Core Idea

So. My main idea for Atlas TaskFlow is to create a system that works for instructors and students coherently. 
I want instructors to be able to use Atlas to create classrooms where they can assign work or tasks to students belonging
to those specific classrooms.

Students, will have a simpler time managing those tasks and also have the ability to create and manage tasks of their own.

## Main Issue

My main gripe with our current system being used, D2L, is that there's only a list of the instructor assigned tasks, but there's
no actual functionality there for students to truly interract with and make use of something meaningful.

Students still need a planner or some other medium to truly manage their workload still.

## Local development and deployment

Development uses SQL Server LocalDB through `atlasTaskflow/appsettings.Development.json`.
Install SQL Server Express LocalDB (included with Visual Studio) before running the app.
The application applies the committed EF Core migrations and seeds the development admin
account when the local database is available.

The production connection string must be supplied by the hosting provider as the
`ConnectionStrings__DefaultConnection` environment variable. Do not put production
credentials in `appsettings.json` or commit them to the repository.

When the schema changes, create and test a migration locally:

```powershell
dotnet ef migrations add DescribeChange --project atlasTaskflow
dotnet ef database update --project atlasTaskflow
```

Commit the migration files. Before deploying, generate a reviewed idempotent script and
run it against the live database:

```powershell
dotnet ef migrations script --idempotent --project atlasTaskflow -o deploy.sql
```


