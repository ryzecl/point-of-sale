<?php

namespace App\Contracts;

interface AppSettingsStore
{
    public function get(string $key, mixed $default = null): mixed;

    public function getBool(string $key, bool $default = false): bool;

    public function set(string $group, string $key, mixed $value, bool $encrypt = false): void;

    /**
     * @param  array<string, mixed>  $values
     * @param  array<int, string>  $clearKeys
     */
    public function setMany(string $group, array $values, array $clearKeys = []): void;

    /**
     * @return array{name: string, address: string, phone: string, receipt_footer: string, show_cashier_on_receipt: bool, show_table_on_receipt: bool}
     */
    public function getStoreSettings(): array;

    /**
     * @return array{tax_enabled: bool, tax_rate: float, tax_rate_decimal: float, tax_label: string, order_prefix: string, require_table_number: bool, default_min_stock: int}
     */
    public function getTaxAndOrderSettings(): array;

    /**
     * @return array{cash_enabled: bool, non_cash_enabled: bool, active_provider: string}
     */
    public function getPaymentSettingsPublic(): array;

    /**
     * @return array{store: array<string, mixed>, tax: array<string, mixed>, payment: array<string, mixed>}
     */
    public function getPublicSettings(): array;

    /**
     * @return array{is_production: bool, client_key: string, server_key: string, signature_key: string, snap_url: string, server_key_source: string, signature_key_source: string}
     */
    public function getMidtransConfig(): array;

    /**
     * @return array{label: string, instructions: string, image_path: string, image_url: string}
     */
    public function getManualQrisConfig(): array;
}
