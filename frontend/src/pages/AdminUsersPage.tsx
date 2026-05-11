import { useEffect, useState } from "react";
import { api } from "../api/client";
import type { User } from "../api/types";
import ConfirmDialog from "../components/ConfirmDialog";
import { useToast } from "../components/ToastContext";

type PendingRoleChange = {
  user: User;
  role: string;
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [pendingRoleChange, setPendingRoleChange] = useState<PendingRoleChange | null>(null);
  const [isUpdatingRole, setIsUpdatingRole] = useState(false);
  const [search, setSearch] = useState("");
  const { showToast } = useToast();

  const loadUsers = async () => {
    setIsLoadingUsers(true);

    try {
      const response = await api.getUsers();
      setUsers(response);
    } finally {
      setIsLoadingUsers(false);
    }
  };

  useEffect(() => {
    loadUsers().catch(() => undefined);
  }, []);

  const filteredUsers = users.filter((user) => {
    const value = search.trim().toLowerCase();
    if (!value) {
      return true;
    }

    return (
      user.fullName.toLowerCase().includes(value) ||
      user.email.toLowerCase().includes(value) ||
      user.role.toLowerCase().includes(value)
    );
  });

  const handleRoleUpdate = async () => {
    if (!pendingRoleChange) {
      return;
    }

    setIsUpdatingRole(true);

    try {
      await api.updateUserRole(pendingRoleChange.user.id, pendingRoleChange.role);
      showToast({
        title: "Role updated",
        message: `${pendingRoleChange.user.fullName} is now a ${pendingRoleChange.role}.`,
        tone: "success"
      });
      setPendingRoleChange(null);
      await loadUsers();
    } catch (error) {
      showToast({
        title: "Role update failed",
        message: error instanceof Error ? error.message : "Unable to update role.",
        tone: "error"
      });
    } finally {
      setIsUpdatingRole(false);
    }
  };

  return (
    <section className="stack-large admin-users-page">
      <div className="admin-page-header">
        <div>
          <p className="eyebrow">Access Control</p>
          <h1>User management</h1>
          <p className="muted-text">Review accounts, roles, and permission coverage.</p>
        </div>
        <div className="admin-header-metrics">
          <div className="admin-mini-stat">
            <span>Total Users</span>
            <strong>{users.length}</strong>
          </div>
          <div className="admin-mini-stat">
            <span>Visible Rows</span>
            <strong>{filteredUsers.length}</strong>
          </div>
        </div>
      </div>

      <section className="panel stack-medium admin-table-panel">
        <div className="admin-section-heading">
          <div>
            <h2>Team access list</h2>
            <p className="muted-text">Switch roles and inspect permission bundles at a glance.</p>
          </div>
          <input
            className="admin-table-search"
            placeholder="Search by name, email, or role"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="admin-table">
          <div className="admin-table-head admin-users-table">
            <span>User</span>
            <span>Role</span>
            <span>Permissions</span>
            <span>Update</span>
          </div>

          <div className="admin-table-body">
            {isLoadingUsers &&
              Array.from({ length: 5 }).map((_, index) => (
                <div className="admin-table-row admin-users-table admin-skeleton-row" key={`user-skeleton-${index}`}>
                  <div className="admin-table-primary">
                    <span className="skeleton-block skeleton-line-lg" />
                    <span className="skeleton-block skeleton-line-sm" />
                  </div>
                  <span className="skeleton-block skeleton-pill" />
                  <div className="permission-chip-row">
                    <span className="skeleton-block skeleton-pill" />
                    <span className="skeleton-block skeleton-pill" />
                  </div>
                  <span className="skeleton-block skeleton-button" />
                </div>
              ))}

            {!isLoadingUsers &&
              filteredUsers.map((user) => (
                <div className="admin-table-row admin-users-table" key={user.id}>
                  <div className="admin-table-primary">
                    <strong>{user.fullName}</strong>
                    <small>{user.email}</small>
                  </div>
                  <span className="admin-role-pill">{user.role}</span>
                  <div className="permission-chip-row admin-permission-chip-row">
                    {user.permissions.map((permission) => (
                      <span className="permission-chip" key={permission}>
                        {permission}
                      </span>
                    ))}
                  </div>

                  <select
                    className="admin-role-select"
                    onChange={(event) =>
                      setPendingRoleChange({
                        user,
                        role: event.target.value
                      })
                    }
                    value={pendingRoleChange?.user.id === user.id ? pendingRoleChange.role : user.role}
                  >
                    <option value="Admin">Admin</option>
                    <option value="Customer">Customer</option>
                  </select>
                </div>
              ))}

            {!isLoadingUsers && filteredUsers.length === 0 && (
              <div className="admin-empty-state">
                <strong>No users found</strong>
                <span>Try another search term to find the account you need.</span>
              </div>
            )}
          </div>
        </div>
      </section>

      <ConfirmDialog
        confirmLabel={isUpdatingRole ? "Updating..." : "Confirm role change"}
        isOpen={pendingRoleChange !== null}
        isProcessing={isUpdatingRole}
        message={
          pendingRoleChange
            ? `${pendingRoleChange.user.fullName} will be changed to ${pendingRoleChange.role}.`
            : ""
        }
        onCancel={() => {
          if (!isUpdatingRole) {
            setPendingRoleChange(null);
          }
        }}
        onConfirm={handleRoleUpdate}
        title="Apply new user role?"
      />
    </section>
  );
}
