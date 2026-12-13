import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  BarChart3,
  Calendar,
  Settings,
  Server,
  Menu,
  X,
  Users,
  Book,
  Trophy,
  Shield,
  User,
  Target,
} from 'lucide-react';
import { useSidebar } from './SidebarContext';
import { useAuth } from '../../contexts/AuthContext';
import type { UserRole } from '../../lib/types';

interface NavigationItem {
  name: string;
  href: string;
  icon: React.ElementType;
  roles?: UserRole[];
  alwaysVisible?: boolean;
  adminOnly?: boolean;
}

// Navigation items organized by role-based access
const allNavigation: NavigationItem[] = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, alwaysVisible: true },
  { name: 'Trades', href: '/trades', icon: ShoppingBag, alwaysVisible: true },
  { name: 'Accounts', href: '/accounts', icon: Users, alwaysVisible: true },
  { name: 'Stats', href: '/stats', icon: BarChart3, alwaysVisible: true },
  { name: 'Reports', href: '/reports', icon: BarChart3 },
  { name: 'Calendar', href: '/calendar', icon: Calendar, alwaysVisible: true },
  { name: 'Settings', href: '/settings', icon: Settings },
  { name: 'Notebook', href: '/notebook', icon: Book },
  { name: 'Plays', href: '/plays', icon: Book },
  { name: 'Prop Firms', href: '/prop-firms', icon: Trophy },
  { name: 'Admin Panel', href: '/admin', icon: Shield, adminOnly: true },
  { name: 'Traders', href: '/traders', icon: User, adminOnly: true },
  { name: 'Portfolio', href: '/portfolio', icon: Target, adminOnly: true },
];

export default function Sidebar() {
  const { collapsed, toggleCollapsed } = useSidebar();
  const { isAdmin, myRole } = useAuth();

  // Filter navigation based on user role
  const filteredNavigation = allNavigation.filter((item) => {
    // Always show if marked as alwaysVisible
    if (item.alwaysVisible) return true;
    // Admin-only routes
    if (item.adminOnly) {
      return isAdmin;
    }
    // Role-based access
    if (item.roles && myRole) {
      return item.roles.includes(myRole);
    }
    // Default: show to all authenticated users
    return true;
  });

  return (
    <>
      {/* Mobile sidebar toggle */}
      <button
        onClick={toggleCollapsed}
        className="fixed top-4 left-4 z-50 p-2 rounded-lg bg-white dark:bg-gray-800 shadow-lg hover:bg-gray-100 dark:hover:bg-gray-700 lg:hidden"
        aria-label="Toggle sidebar"
      >
        {collapsed ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Desktop sidebar */}
      <aside
        className={`
          hidden lg:block w-64 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800
          transition-all duration-300 ${collapsed ? 'w-16' : 'w-64'}
        `}
      >
        <nav className="p-4">
          <div className="mb-6">
            <h1 className={`text-xl font-bold text-gray-900 dark:text-white ${collapsed ? 'text-sm' : 'text-lg'}`}>
              {!collapsed && 'DAS Expert Pro'}
            </h1>
          </div>

          <ul className="space-y-1">
            {filteredNavigation.map((item) => (
              <li key={item.name}>
                <NavLink
                  to={item.href}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors
                     ${isActive
                      ? 'bg-primary-100 dark:bg-primary-900 text-primary-600 dark:text-primary-400'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`
                  }
                >
                  <item.icon size={20} />
                  <span className={collapsed ? 'hidden' : 'block'}>{item.name}</span>
                </NavLink>
              </li>
            ))}
          </ul>

          {/* Status indicator */}
          <div className="mt-6">
            <button
              onClick={() => (collapsed ? toggleCollapsed() : toggleCollapsed())}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              <Server size={20} />
              <span className={collapsed ? 'hidden' : 'block'}>Collapse</span>
            </button>
          </div>
        </nav>
      </aside>

      {/* Mobile sidebar overlay */}
      {!collapsed && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-black/50"
          onClick={toggleCollapsed}
        />
      )}
    </>
  );
}