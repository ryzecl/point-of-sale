<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Toggleable Feature Modules
    |--------------------------------------------------------------------------
    |
    | Register self-contained module service providers under app/Modules/*.
    | Each provider registers its ModuleDefinition, MenuRegistry items, and
    | loads its own routes wrapped in the "module:<key>" middleware.
    |
    */
    'providers' => [
        App\Modules\OnlineOrdering\Providers\OnlineOrderingServiceProvider::class,
    ],
];
