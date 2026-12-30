import { Link } from '@inertiajs/react';
import {
    ChartLine,
    ClipboardPen,
    LayoutGrid,
    NotepadText,
    Settings,
    ShieldUser,
    ShoppingCart,
    Tags,
    Users,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { usePermission } from '@/hooks/use-permission';
import { dashboard } from '@/routes';
import type { NavGroup } from '@/types';

const navGroups: NavGroup[] = [
    {
        label: 'Overview',
        items: [
            {
                title: 'Dashboard',
                href: dashboard(),
                icon: LayoutGrid,
                permissions: ['dashboard.view'],
            },
        ],
    },
    {
        label: 'Operations',
        items: [
            {
                title: 'Cashier',
                href: '/cashier',
                icon: ShoppingCart,
                permissions: ['pos.access'],
            },
            {
                title: 'Orders',
                href: '/orders',
                icon: ClipboardPen,
                permissions: ['order.access'],
            },
        ],
    },
    {
        label: 'Catalog',
        items: [
            {
                title: 'Menu',
                href: '/items',
                icon: NotepadText,
                permissions: ['item.view'],
            },
            {
                title: 'Categories',
                href: '/categories',
                icon: Tags,
                permissions: ['category.view'],
            },
        ],
    },
    {
        label: 'Analytics',
        items: [
            {
                title: 'Sales Report',
                href: '/reports/sales',
                icon: ChartLine,
                permissions: ['report.view'],
            },
        ],
    },
    {
        label: 'Access Control',
        items: [
            {
                title: 'Users',
                href: '/users',
                icon: Users,
                permissions: ['user.view'],
            },
            {
                title: 'Roles',
                href: '/roles',
                icon: ShieldUser,
                permissions: ['role.view'],
            },
        ],
    },
    {
        label: 'System',
        items: [
            {
                title: 'App Settings',
                href: '/app-settings',
                icon: Settings,
                permissions: [
                    'setting.store.manage',
                    'setting.payment.manage',
                ],
            },
        ],
    },
];

export function AppSidebar() {
    const { hasRole, hasAnyPermission } = usePermission();

    const filteredNavGroups = navGroups
        .map((group) => ({
            ...group,
            items: group.items.filter((item) => {
                if (!item.roles && !item.permissions) {
                    return true;
                }

                const roleMatch = item.roles
                    ? item.roles.some((role) => hasRole(role))
                    : false;
                const permissionMatch = item.permissions
                    ? hasAnyPermission(item.permissions)
                    : false;

                return roleMatch || permissionMatch;
            }),
        }))
        .filter((group) => group.items.length > 0);

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain groups={filteredNavGroups} />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
