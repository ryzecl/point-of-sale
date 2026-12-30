import { Head } from '@inertiajs/react';
import { Blocks, CreditCard, Mail, Percent, Store } from 'lucide-react';
import { useState } from 'react';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import type {
    AdminPaymentSettings,
    AvailablePaymentProvider,
    ModuleAdminItem,
    StoreSettings,
    TaxOrderSettings,
} from '@/types';
import EmailSettingsForm from './components/EmailSettingsForm';
import type { EmailSettings } from './components/EmailSettingsForm';
import ModulesSettingsForm from './components/ModulesSettingsForm';
import PaymentSettingsForm from './components/PaymentSettingsForm';
import StoreSettingsForm from './components/StoreSettingsForm';
import TaxOrderSettingsForm from './components/TaxOrderSettingsForm';

type SettingsSection = 'store' | 'tax' | 'payment' | 'modules' | 'email';

interface AppSettingsPageProps {
    canManageStore: boolean;
    canManagePayment: boolean;
    canManageModules: boolean;
    storeSettings: StoreSettings | null;
    taxOrderSettings: TaxOrderSettings | null;
    paymentSettings: AdminPaymentSettings | null;
    availableProviders: AvailablePaymentProvider[];
    modules: ModuleAdminItem[];
    emailSettings: EmailSettings | null;
}

export default function Index({
    canManageStore,
    canManagePayment,
    canManageModules,
    storeSettings,
    taxOrderSettings,
    paymentSettings,
    availableProviders,
    modules,
    emailSettings,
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
        {
            id: 'modules',
            label: 'Feature Modules',
            icon: Blocks,
            visible: canManageModules,
        },
        {
            id: 'email',
            label: 'Email',
            icon: Mail,
            visible: emailSettings !== null,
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
                description="Configure store identity, thermal receipts, tax rules, payment gateways, and active feature modules."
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

                    {activeSection === 'modules' && canManageModules && (
                        <ModulesSettingsForm initialModules={modules} />
                    )}

                    {activeSection === 'email' && emailSettings && (
                        <EmailSettingsForm initialSettings={emailSettings} />
                    )}
                </div>
            </div>
        </div>
    );
}

Index.layout = {
    breadcrumbs: [{ title: 'App Settings', href: '/app-settings' }],
};
