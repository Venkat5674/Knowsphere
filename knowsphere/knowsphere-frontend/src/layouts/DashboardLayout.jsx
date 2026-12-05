import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sparkles,
  SquarePen,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useToast } from '../hooks/useToast.js';
import { deleteConversation, listConversations } from '../services/conversationService.js';
import ThemeToggle from '../components/ThemeToggle.jsx';

const NAV_ITEMS = [
  { to: '/chat', label: 'AI Chat', icon: MessageSquare, end: true },
  { to: '/documents', label: 'My Documents', icon: FileText },
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/history', label: 'Chat History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const ROUTE_TITLES = {
  '/dashboard': 'Overview',
  '/documents': 'My Documents',
  '/chat': 'KnowSphere',
  '/history': 'Chat History',
  '/settings': 'Settings',
};

export const CONVERSATIONS_UPDATED_EVENT = 'knowsphere:conversations-updated';

function getInitials(name, email) {
  const source = (name || email || 'KS').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [sidebarChats, setSidebarChats] = useState([]);
  const [loadingChats, setLoadingChats] = useState(true);

  const isChatRoute = location.pathname.startsWith('/chat');
  const activeChatId = location.pathname.startsWith('/chat/')
    ? location.pathname.slice('/chat/'.length).split('/')[0]
    : null;

  const currentSection =
    Object.entries(ROUTE_TITLES).find(([path]) => location.pathname.startsWith(path))?.[1] ||
    'KnowSphere';

  const loadSidebarChats = useCallback(async () => {
    try {
      const data = await listConversations();
      setSidebarChats(Array.isArray(data) ? data : []);
    } catch {
      // Silently ignore in sidebar if network/session is transiently unavailable
    } finally {
      setLoadingChats(false);
    }
  }, []);

  useEffect(() => {
    loadSidebarChats();
  }, [loadSidebarChats, location.pathname]);

  useEffect(() => {
    const handleSync = () => {
      loadSidebarChats();
    };
    window.addEventListener(CONVERSATIONS_UPDATED_EVENT, handleSync);
    return () => window.removeEventListener(CONVERSATIONS_UPDATED_EVENT, handleSync);
  }, [loadSidebarChats]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const handleLogout = async () => {
    await logout();
    showToast({ type: 'success', title: 'Signed out', message: 'You have been signed out of KnowSphere.' });
    navigate('/login');
  };

  const handleDeleteSidebarChat = async (event, conv) => {
    event.preventDefault();
    event.stopPropagation();
    try {
      await deleteConversation(conv.id);
      setSidebarChats((prev) => prev.filter((item) => item.id !== conv.id));
      window.dispatchEvent(new CustomEvent(CONVERSATIONS_UPDATED_EVENT));
      if (activeChatId === conv.id) {
        navigate('/chat', { replace: true });
      }
      showToast({ type: 'success', title: 'Conversation deleted', message: 'Removed from chat history.' });
    } catch (err) {
      showToast({ type: 'error', title: 'Delete failed', message: err?.message || 'Could not delete conversation.' });
    }
  };

  const initials = getInitials(user?.fullName, user?.email);

  const renderSidebarContent = (isMobile) => (
    <div className="flex h-full flex-col bg-[#f9f9f9] text-[#0d0d0d] dark:bg-[#171717] dark:text-[#ececec]">
      {/* ChatGPT-style Sidebar Top Controls */}
      <div className="flex h-14 shrink-0 items-center justify-between px-3">
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#555555] transition-colors hover:bg-black/[0.06] hover:text-[#0d0d0d] dark:text-[#b4b4b4] dark:hover:bg-white/[0.08] dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setDesktopSidebarOpen(false)}
            aria-label="Collapse sidebar"
            title="Close sidebar"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#555555] transition-colors hover:bg-black/[0.06] hover:text-[#0d0d0d] dark:text-[#b4b4b4] dark:hover:bg-white/[0.08] dark:hover:text-white"
          >
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        <Link
          to="/chat"
          onClick={() => isMobile && setMobileMenuOpen(false)}
          aria-label="New chat"
          title="New chat"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#555555] transition-colors hover:bg-black/[0.06] hover:text-[#0d0d0d] dark:text-[#b4b4b4] dark:hover:bg-white/[0.08] dark:hover:text-white"
        >
          <SquarePen className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Brand */}
      <div className="shrink-0 px-3 pb-1">
        <Link
          to="/chat"
          onClick={() => isMobile && setMobileMenuOpen(false)}
          className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 transition-colors hover:bg-black/[0.05] dark:hover:bg-white/[0.06]"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0d0d0d] text-white dark:bg-white dark:text-[#0d0d0d]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="text-sm font-semibold tracking-tight">KnowSphere</span>
        </Link>
      </div>

      {/* Top Workspace Navigation */}
      <nav className="shrink-0 space-y-0.5 px-2.5 py-1" aria-label="Workspace navigation">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => isMobile && setMobileMenuOpen(false)}
            className={({ isActive }) =>
              `flex h-9 items-center gap-3 rounded-lg px-3 text-sm transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-black/[0.07] font-medium text-[#0d0d0d] dark:bg-white/[0.1] dark:text-white'
                  : 'text-[#444444] hover:bg-black/[0.04] hover:text-[#0d0d0d] dark:text-[#b4b4b4] dark:hover:bg-white/[0.06] dark:hover:text-white'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Scrollable ChatGPT-style Chat History below Settings up to User/Logout */}
      <div className="mt-2 flex min-h-0 flex-1 flex-col border-t border-black/[0.06] pt-2.5 dark:border-white/[0.06]">
        <div className="flex items-center justify-between px-4 pb-1.5">
          <span className="text-[11px] font-medium text-[#737373] dark:text-[#8e8e8e]">
            Your chats
          </span>
          {sidebarChats.length > 0 && (
            <span className="text-[11px] text-[#8e8e8e] tabular-nums">{sidebarChats.length}</span>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2" aria-label="Recent chats">
          {loadingChats ? (
            <div className="space-y-1.5 px-1">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-8 animate-pulse rounded-lg bg-black/[0.05] dark:bg-white/[0.05]" />
              ))}
            </div>
          ) : sidebarChats.length === 0 ? (
            <p className="px-2.5 py-2 text-xs text-[#737373] dark:text-[#8e8e8e]">
              No chats yet
            </p>
          ) : (
            <ul className="space-y-0.5">
              {sidebarChats.map((conv) => {
                const isActive = activeChatId === conv.id;
                return (
                  <li key={conv.id} className="group relative flex items-center">
                    <Link
                      to={`/chat/${conv.id}`}
                      onClick={() => isMobile && setMobileMenuOpen(false)}
                      title={conv.title}
                      className={`flex h-9 min-w-0 flex-1 items-center rounded-lg px-2.5 pr-8 text-[13px] transition-colors ${
                        isActive
                          ? 'bg-black/[0.08] font-medium text-[#0d0d0d] dark:bg-white/[0.11] dark:text-white'
                          : 'text-[#333333] hover:bg-black/[0.04] dark:text-[#d4d4d4] dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      <span className="truncate">{conv.title}</span>
                    </Link>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteSidebarChat(e, conv)}
                      aria-label={`Delete chat ${conv.title}`}
                      className="absolute right-1 flex h-7 w-7 items-center justify-center rounded-md text-[#737373] opacity-0 transition-opacity hover:bg-black/[0.06] hover:text-rose-600 group-hover:opacity-100 focus:opacity-100 dark:text-[#9a9a9a] dark:hover:bg-white/[0.08] dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Bottom User / Logout Section */}
      <div className="shrink-0 border-t border-black/[0.06] p-2.5 dark:border-white/[0.08]">
        <div className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0d0d0d] text-xs font-semibold text-white dark:bg-[#ececec] dark:text-[#0d0d0d]">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-[#0d0d0d] dark:text-[#ececec]">
                {user?.fullName || 'Workspace User'}
              </p>
              <p className="truncate text-[11px] text-[#666666] dark:text-[#9a9a9a]">
                {user?.email || ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            aria-label="Log out"
            title="Log out"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#666666] transition-colors hover:bg-black/[0.06] hover:text-rose-600 dark:text-[#b4b4b4] dark:hover:bg-white/[0.08] dark:hover:text-rose-400"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-white text-[#0d0d0d] dark:bg-[#212121] dark:text-[#ececec]">
      {/* Desktop Collapsible Sidebar */}
      {desktopSidebarOpen && (
        <aside className="sticky top-0 hidden h-dvh w-[260px] shrink-0 border-r border-black/[0.06] lg:block dark:border-white/[0.06]">
          {renderSidebarContent(false)}
        </aside>
      )}

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[260px] max-w-[85vw] shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 bg-white/90 px-3 backdrop-blur-md sm:px-5 dark:bg-[#212121]/90">
          <div className="flex min-w-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#555555] transition-colors hover:bg-black/[0.06] lg:hidden dark:text-[#b4b4b4] dark:hover:bg-white/[0.08]"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            {!desktopSidebarOpen && (
              <div className="hidden items-center gap-1 lg:flex">
                <button
                  type="button"
                  onClick={() => setDesktopSidebarOpen(true)}
                  aria-label="Open sidebar"
                  title="Open sidebar"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#555555] transition-colors hover:bg-black/[0.06] hover:text-[#0d0d0d] dark:text-[#b4b4b4] dark:hover:bg-white/[0.08] dark:hover:text-white"
                >
                  <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
                </button>
                <Link
                  to="/chat"
                  aria-label="New chat"
                  title="New chat"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#555555] transition-colors hover:bg-black/[0.06] hover:text-[#0d0d0d] dark:text-[#b4b4b4] dark:hover:bg-white/[0.08] dark:hover:text-white"
                >
                  <SquarePen className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            )}

            <span className="px-2 text-sm font-semibold text-[#0d0d0d] dark:text-[#ececec]">
              {currentSection}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
          </div>
        </header>

        <main className={isChatRoute ? 'flex-1 p-0' : 'flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8'}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
