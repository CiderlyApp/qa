import {
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  FolderGit2,
  LayoutDashboard,
  Play,
  Settings,
  TestTube2,
} from 'lucide-react';

import './App.css';

type NavItem = {
  label: string;
  icon: typeof LayoutDashboard;
  active?: boolean;
};

const navigation: NavItem[] = [
  {
    label: 'Dashboard',
    icon: LayoutDashboard,
    active: true,
  },
  {
    label: 'Projects',
    icon: FolderGit2,
  },
  {
    label: 'Test Cases',
    icon: ClipboardList,
  },
  {
    label: 'Test Plans',
    icon: TestTube2,
  },
  {
    label: 'Test Runs',
    icon: Play,
  },
  {
    label: 'Statistics',
    icon: BarChart3,
  },
];

const recentRuns = [
  {
    name: 'Regression — API',
    project: 'QA Platform',
    status: 'Passed',
    passed: 142,
    failed: 3,
    skipped: 5,
    duration: '4m 32s',
  },
  {
    name: 'Smoke — Web',
    project: 'Ciderly',
    status: 'Failed',
    passed: 38,
    failed: 2,
    skipped: 0,
    duration: '1m 18s',
  },
  {
    name: 'Release 0.1.0',
    project: 'QA Platform',
    status: 'Passed',
    passed: 86,
    failed: 0,
    skipped: 4,
    duration: '2m 41s',
  },
];

function App() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">Q</div>

          <div>
            <div className="brand-name">QA Platform</div>
            <div className="brand-version">v0.1.0</div>
          </div>
        </div>

        <div className="workspace-selector">
          <div className="workspace-icon">Q</div>

          <div className="workspace-info">
            <span>QA Platform</span>
            <small>Workspace</small>
          </div>

          <ChevronDown size={16} />
        </div>

        <nav className="navigation">
          <div className="navigation-label">WORKSPACE</div>

          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                className={`nav-item ${item.active ? 'active' : ''}`}
                key={item.label}
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <button className="nav-item">
            <Settings size={18} strokeWidth={1.8} />
            <span>Settings</span>
          </button>

          <div className="user-card">
            <div className="avatar">QA</div>

            <div>
              <strong>QA Engineer</strong>
              <span>Administrator</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <div className="breadcrumb">Workspace / Dashboard</div>
            <h1>Dashboard</h1>
          </div>

          <button className="primary-button">
            <Play size={17} />
            Run tests
          </button>
        </header>

        <div className="content">
          <section className="stats-grid">
            <StatCard
              title="Test cases"
              value="1,248"
              change="+42 this month"
              icon={<ClipboardList size={20} />}
            />

            <StatCard
              title="Automated"
              value="846"
              change="67.8% coverage"
              icon={<TestTube2 size={20} />}
            />

            <StatCard
              title="Pass rate"
              value="96.4%"
              change="+2.1% this week"
              icon={<CheckCircle2 size={20} />}
            />

            <StatCard
              title="Active projects"
              value="8"
              change="3 test runs today"
              icon={<FolderGit2 size={20} />}
            />
          </section>

          <section className="dashboard-grid">
            <div className="panel runs-panel">
              <div className="panel-header">
                <div>
                  <h2>Recent test runs</h2>
                  <p>Latest automated and manual executions</p>
                </div>

                <button className="ghost-button">View all</button>
              </div>

              <div className="runs-table">
                <div className="table-row table-head">
                  <span>Run</span>
                  <span>Status</span>
                  <span>Results</span>
                  <span>Duration</span>
                </div>

                {recentRuns.map((run) => (
                  <div className="table-row" key={run.name}>
                    <div className="run-name">
                      <strong>{run.name}</strong>
                      <span>{run.project}</span>
                    </div>

                    <StatusBadge status={run.status} />

                    <div className="result-counts">
                      <span className="passed">{run.passed} passed</span>
                      <span className="failed">{run.failed} failed</span>
                      <span className="skipped">{run.skipped} skipped</span>
                    </div>

                    <span className="duration">{run.duration}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel">
              <div className="panel-header">
                <div>
                  <h2>Test health</h2>
                  <p>Current workspace status</p>
                </div>
              </div>

              <div className="health-score">
                <div className="score">96.4%</div>
                <span>Overall pass rate</span>
              </div>

              <div className="health-bar">
                <div />
              </div>

              <div className="health-list">
                <HealthRow label="Passed" value="1,204" />
                <HealthRow label="Failed" value="27" />
                <HealthRow label="Skipped" value="17" />
              </div>
            </div>
          </section>

          <section className="panel quick-panel">
            <div className="panel-header">
              <div>
                <h2>Quick actions</h2>
                <p>Start working with your test assets</p>
              </div>
            </div>

            <div className="quick-actions">
              <QuickAction
                icon={<FolderGit2 size={20} />}
                title="Add project"
                description="Connect a repository"
              />

              <QuickAction
                icon={<ClipboardList size={20} />}
                title="Create test case"
                description="Add a manual case"
              />

              <QuickAction
                icon={<TestTube2 size={20} />}
                title="Create test plan"
                description="Combine manual and automated tests"
              />

              <QuickAction
                icon={<Play size={20} />}
                title="Start a run"
                description="Execute a test plan"
              />
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

function StatCard({
  title,
  value,
  change,
  icon,
}: {
  title: string;
  value: string;
  change: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>

      <div className="stat-content">
        <span>{title}</span>
        <strong>{value}</strong>
        <small>{change}</small>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const className = status.toLowerCase();

  return (
    <span className={`status-badge ${className}`}>
      <span className="status-dot" />
      {status}
    </span>
  );
}

function HealthRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="health-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function QuickAction({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <button className="quick-action">
      <div className="quick-action-icon">{icon}</div>

      <div>
        <strong>{title}</strong>
        <span>{description}</span>
      </div>
    </button>
  );
}

export default App;