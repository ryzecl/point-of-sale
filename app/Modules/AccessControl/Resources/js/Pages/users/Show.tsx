import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    Calendar,
    Clock,
    Mail,
    Shield,
    ShieldCheck,
    UserIcon,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import type { User } from '@/types';
import {
    formatPermissionLabel,
    groupPermissions,
} from '../../Components/PermissionMatrix';

interface ShowProps {
    user: { data: User };
}

export default function Show({ user }: ShowProps) {
    const userData = user.data;

    const name = userData.name || 'Unknown User';
    const initials = name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();

    const createdAt = userData.created_at
        ? new Date(userData.created_at).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
          })
        : '-';

    const updatedAt = userData.updated_at
        ? new Date(userData.updated_at).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
          })
        : '-';

    const directSet = new Set(userData.direct_permissions ?? []);
    const revokedPermissions = userData.revoked_permissions ?? [];
    const effectivePermissions = userData.effective_permissions ?? [];
    const effectiveGroups = groupPermissions(effectivePermissions);

    return (
        <>
            <Head title={`User Profile - ${name}`} />
            <div className="container mx-auto max-w-5xl space-y-6 p-5 pt-6 pb-12">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-center space-x-4">
                        <Link href="/users">
                            <Button
                                variant="outline"
                                size="icon"
                                className="h-9 w-9 shrink-0"
                            >
                                <ArrowLeft
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                                <span className="sr-only">Back</span>
                            </Button>
                        </Link>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight">
                                User Profile
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                Detailed information for {name}.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="grid items-start gap-6 md:grid-cols-3">
                    <Card className="h-full border border-border bg-card surface-ring md:col-span-1">
                        <CardContent className="flex flex-col items-center p-6 pt-8 text-center">
                            <div className="mb-5 flex h-24 w-24 items-center justify-center rounded-full bg-primary text-3xl font-bold text-primary-foreground">
                                {initials}
                            </div>
                            <h2 className="text-xl font-bold capitalize">
                                {name}
                            </h2>
                            <div className="mt-2 mb-5 flex flex-wrap items-center justify-center gap-1.5">
                                <Badge
                                    variant="secondary"
                                    className="px-3 py-1 text-xs font-semibold tracking-wider uppercase"
                                >
                                    {userData.role?.role_name || 'No Role'}
                                </Badge>
                                {userData.has_custom_permissions && (
                                    <Badge className="border border-blue-200 bg-blue-100 font-mono text-[10px] text-blue-800 dark:border-blue-800/60 dark:bg-blue-950/60 dark:text-blue-300">
                                        Custom Access
                                    </Badge>
                                )}
                            </div>
                            <div className="flex items-center justify-center gap-2 rounded-lg bg-muted px-4 py-2 text-sm break-all text-zinc-600 dark:text-zinc-300">
                                <Mail
                                    className="h-4 w-4 shrink-0"
                                    aria-hidden="true"
                                />
                                {userData.email}
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="h-full border border-border bg-card surface-ring md:col-span-2">
                        <CardHeader className="border-b bg-muted/20 pb-5">
                            <CardTitle className="flex items-center gap-2 text-lg">
                                <UserIcon
                                    className="h-5 w-5 text-primary"
                                    aria-hidden="true"
                                />
                                Account Details
                            </CardTitle>
                            <CardDescription>
                                Comprehensive system record for this user
                                account.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="p-0">
                            <dl className="divide-y divide-border">
                                <div className="flex flex-col gap-2 px-6 py-4 transition-colors hover:bg-muted/10 sm:flex-row sm:items-center sm:justify-between">
                                    <dt className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                                        <UserIcon
                                            className="h-4 w-4 text-muted-foreground/70"
                                            aria-hidden="true"
                                        />
                                        Full Name
                                    </dt>
                                    <dd className="text-sm font-medium text-foreground capitalize">
                                        {name}
                                    </dd>
                                </div>
                                <div className="flex flex-col gap-2 px-6 py-4 transition-colors hover:bg-muted/10 sm:flex-row sm:items-center sm:justify-between">
                                    <dt className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                                        <Mail
                                            className="h-4 w-4 text-muted-foreground/70"
                                            aria-hidden="true"
                                        />
                                        Email Address
                                    </dt>
                                    <dd className="text-sm font-medium text-foreground">
                                        {userData.email}
                                    </dd>
                                </div>
                                <div className="flex flex-col gap-2 px-6 py-4 transition-colors hover:bg-muted/10 sm:flex-row sm:items-center sm:justify-between">
                                    <dt className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                                        <Shield
                                            className="h-4 w-4 text-muted-foreground/70"
                                            aria-hidden="true"
                                        />
                                        Assigned Role
                                    </dt>
                                    <dd className="rounded bg-primary/10 px-2 py-0.5 text-sm font-medium text-primary uppercase">
                                        {userData.role?.role_name || 'N/A'}
                                    </dd>
                                </div>
                                <div className="flex flex-col gap-2 px-6 py-4 transition-colors hover:bg-muted/10 sm:flex-row sm:items-center sm:justify-between">
                                    <dt className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                                        <Calendar
                                            className="h-4 w-4 text-muted-foreground/70"
                                            aria-hidden="true"
                                        />
                                        Account Created
                                    </dt>
                                    <dd className="text-sm font-medium text-foreground tabular-nums">
                                        {createdAt}
                                    </dd>
                                </div>
                                <div className="flex flex-col gap-2 px-6 py-4 transition-colors hover:bg-muted/10 sm:flex-row sm:items-center sm:justify-between">
                                    <dt className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                                        <Clock
                                            className="h-4 w-4 text-muted-foreground/70"
                                            aria-hidden="true"
                                        />
                                        Last Updated
                                    </dt>
                                    <dd className="text-sm font-medium text-muted-foreground tabular-nums">
                                        {updatedAt}
                                    </dd>
                                </div>
                            </dl>
                        </CardContent>
                    </Card>
                </div>

                <Card className="border border-border bg-card surface-ring">
                    <CardHeader className="border-b bg-muted/20 pb-4">
                        <CardTitle className="flex items-center gap-2 text-lg">
                            <ShieldCheck
                                className="h-5 w-5 text-primary"
                                aria-hidden="true"
                            />
                            Effective Permissions
                        </CardTitle>
                        <CardDescription>
                            Final active access after combining base role
                            permissions with per-user grants and restrictions.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-5 p-6">
                        {effectiveGroups.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                This user currently has no active permissions.
                            </p>
                        ) : (
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {effectiveGroups.map((group) => (
                                    <div
                                        key={group.name}
                                        className="space-y-2 rounded-lg border border-border bg-muted/20 p-3.5"
                                    >
                                        <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                            {group.name}
                                        </h3>
                                        <div className="flex flex-wrap gap-1.5">
                                            {group.items.map((permission) => (
                                                <Badge
                                                    key={permission}
                                                    className={
                                                        directSet.has(
                                                            permission,
                                                        )
                                                            ? 'border border-emerald-200 bg-emerald-100 text-[11px] font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300'
                                                            : 'border border-border bg-background text-[11px] font-normal text-foreground'
                                                    }
                                                >
                                                    {formatPermissionLabel(
                                                        permission,
                                                    )}
                                                    {directSet.has(permission)
                                                        ? ' (+ Extra)'
                                                        : ''}
                                                </Badge>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {revokedPermissions.length > 0 && (
                            <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-800/60 dark:bg-amber-950/30">
                                <p className="text-xs font-semibold text-amber-900 dark:text-amber-300">
                                    Restricted from base role
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                    {revokedPermissions.map((permission) => (
                                        <Badge
                                            key={permission}
                                            className="border border-amber-200 bg-amber-100 text-[11px] font-medium text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300"
                                        >
                                            -{' '}
                                            {formatPermissionLabel(permission)}
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

Show.layout = {
    breadcrumbs: [
        { title: 'User Management', href: '/users' },
        { title: 'Profile Detail', href: '#' },
    ],
};
