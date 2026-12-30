import { Head } from '@inertiajs/react';
import { CreditCard, Percent, Store } from 'lucide-react';
import { useState } from 'react';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import type {
    AdminPaymentSettings,
    AvailablePaymentProvider,
    StoreSettings,
    TaxOrderSettings,
} from '@/types';
import PaymentSettingsForm from './components/PaymentSettingsForm';
import StoreSettingsForm from './components/StoreSettingsForm';
import TaxOrderSettingsForm from './components/TaxOrderSettingsForm';

type SettingsSection = 'store' | 'tax' | 'payment';

interface AppSettingsPageProps {
    canManageStore: boolean;
    canManagePayment: boolean;
    storeSettings: StoreSettings | null;
    taxOrderSettings: TaxOrderSettings | null;
    paymentSettings: AdminPaymentSettings | null;
    availableProviders: AvailablePaymentProvider[];
}

export default function Index({
    canManageStore,
    canManagePayment,
    storeSettings,
    taxOrderSettings,
    paymentSettings,
    availableProviders,
}: AppSettingsPageProps) {
    const allSections: Array<{
        id: SettingsSection;
        label: string;
        icon: typeof Store;
        visible: boolean;
    }> = [
        {
            id: 'store',
            label: 'Store & Receipt',
            icon: Store,
            visible: canManageStore && storeSettings !== null,
        },
        {
            id: 'tax',
            label: 'Tax & Cashier',
            icon: Percent,
            visible: canManageStore && taxOrderSettings !== null,
        },
        {
            id: 'payment',
            label: 'Payment Gateway',
            icon: CreditCard,
            visible: canManagePayment && paymentSettings !== null,
        },
    ];

    const sections = allSections.filter((section) => section.visible);

    const [activeSection, setActiveSection] = useState<SettingsSection>(
        sections[0]?.id ?? 'store',
    );

    return (
        <div className="space-y-6 p-4 md:p-6">
            <Head title="App Settings" />

            <Heading
                title="App Settings"
                description="Configure store identity, thermal receipts, tax rules, and payment gateway integrations."
            />

            <div className="flex flex-col gap-6 lg:flex-row lg:gap-10">
                <aside className="w-full shrink-0 lg:w-56">
                    <nav
                        aria-label="App Settings Sections"
                        className="flex flex-wrap gap-2 lg:flex-col lg:gap-1"
                    >
                        {sections.map((section) => {
                            const Icon = section.icon;
                            const isActive = activeSection === section.id;

                            return (
                                <Button
                                    key={section.id}
                                    type="button"
                                    variant={isActive ? 'secondary' : 'ghost'}
                                    onClick={() => setActiveSection(section.id)}
                                    className="min-h-11 justify-start gap-2.5 lg:w-full"
                                    aria-current={isActive ? 'page' : undefined}
                                >
                                    <Icon
                                        className="size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                    <span>{section.label}</span>
                                </Button>
                            );
                        })}
                    </nav>
                </aside>

                <div className="min-w-0 flex-1">
                    {activeSection === 'store' && storeSettings && (
                        <StoreSettingsForm initialSettings={storeSettings} />
                    )}

                    {activeSection === 'tax' && taxOrderSettings && (
                        <TaxOrderSettingsForm
                            initialSettings={taxOrderSettings}
                        />
                    )}

                    {activeSection === 'payment' && paymentSettings && (
                        <PaymentSettingsForm
                            initialSettings={paymentSettings}
                            availableProviders={availableProviders}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}

Index.layout = {
    breadcrumbs: [{ title: 'App Settings', href: '/app-settings' }],
};
