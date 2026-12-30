import { Link } from '@inertiajs/react';
import {
    ChartLine,
    ClipboardPen,
    LayoutGrid,
    NotepadText,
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
import type { NavItem } from '@/types';

const mainNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        href: dashboard(),
        icon: LayoutGrid,
        permissions: ['dashboard.view'],
    },
    {
        title: 'Cashier',
        href: '/cashier',
        icon: ShoppingCart,
        permissions: ['pos.access'],
    },
    {
        title: 'Order',
        href: '/orders',
        icon: ClipboardPen,
        permissions: ['order.access'],
    },
    {
        title: 'Menu',
        href: '/items',
        icon: NotepadText,
        permissions: ['item.view'],
    },
    {
        title: 'Category',
        href: '/categories',
        icon: Tags,
        permissions: ['category.view'],
    },
    {
        title: 'Role',
        href: '/roles',
        icon: ShieldUser,
        permissions: ['role.view'],
    },
    {
        title: 'User',
        href: '/users',
        icon: Users,
        permissions: ['user.view'],
    },
    {
        title: 'Sales Report',
        href: '/reports/sales',
        icon: ChartLine,
        permissions: ['report.view'],
    },
];

export function AppSidebar() {
    const { hasRole, hasAnyPermission } = usePermission();

    const filteredNavItems = mainNavItems.filter((item) => {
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
    });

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
                <NavMain items={filteredNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
