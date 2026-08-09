import { LayoutDashboardIcon, FolderKanbanIcon, FileTextIcon, ListChecksIcon, FilesIcon, UsersIcon, HandshakeIcon, SettingsIcon, LucideIcon } from 'lucide-react';

type Link = {
    href: string;
    label: string;
    icon: LucideIcon;
    badge?: string;
}

export const SIDEBAR_LINKS: Link[] = [
    {
        href: "/app",
        label: "Tableau de bord",
        icon: LayoutDashboardIcon,
    },
    {
        href: "/app/projects",
        label: "Projets",
        icon: FolderKanbanIcon,
    },
    {
        href: "/app/plans",
        label: "Plans",
        icon: FileTextIcon,
        badge: "BETA",
    },
    {
        href: "/app/tasks",
        label: "Tâches",
        icon: ListChecksIcon,
    },
    {
        href: "/app/documents",
        label: "Documents",
        icon: FilesIcon,
    },
    {
        href: "/app/team",
        label: "Équipe",
        icon: UsersIcon,
    },
    {
        href: "/app/partners",
        label: "Partenaires",
        icon: HandshakeIcon,
    },
    {
        href: "/app/settings",
        label: "Paramètres",
        icon: SettingsIcon,
    },
];

export const FOOTER_LINKS = [
    {
        title: "Product",
        links: [
            { name: "Home", href: "/" },
            { name: "Features", href: "/" },
            { name: "Pricing", href: "/" },
            { name: "Contact", href: "/" },
            { name: "Download", href: "/" },
        ],
    },
    {
        title: "Resources",
        links: [
            { name: "Blog", href: "/blog" },
            { name: "Help Center", href: "/help-center" },
            { name: "Community", href: "/community" },
            { name: "Guides", href: "/guides" },
        ],
    },
    {
        title: "Legal",
        links: [
            { name: "Privacy", href: "/privacy" },
            { name: "Terms", href: "/terms" },
            { name: "Cookies", href: "/cookies" },
        ],
    },
    {
        title: "Developers",
        links: [
            { name: "API Docs", href: "/api-docs" },
            { name: "SDKs", href: "/sdks" },
            { name: "Tools", href: "/tools" },
            { name: "Open Source", href: "/open-source" },
            { name: "Changelog", href: "/changelog" },
        ],
    },
];
