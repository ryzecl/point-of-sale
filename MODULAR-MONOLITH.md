# Modular Monolith

This application uses a Laravel 13 modular monolith. The current architecture, module ownership, cross-module contracts, and commands are documented in [ARCHITECTURE.md](ARCHITECTURE.md) and [AGENTS.md](AGENTS.md).

## Project rules

- Shared kernel code belongs in `app/`.
- Business domains belong in `app/Modules/<Name>/`.
- Modules must not import another module's classes directly. Use shared contracts, DTOs, enums, and events.
- Each module owns its routes, migrations, controllers, services, models, frontend pages, and tests.
- Register module providers in `config/modules.php`.
- Scaffold modules with `php artisan make:module <Name> --key=<key> --description="..."`.

`ARCHITECTURE.md` is the detailed source of truth. This short file remains as a compatibility pointer for existing links and tooling.
