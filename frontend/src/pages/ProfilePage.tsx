import { FormEvent, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "../api/client";
import type { Address, User } from "../api/types";
import ConfirmDialog from "../components/ConfirmDialog";
import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import { useToast } from "../components/ToastContext";
import { useAuth } from "../features/auth/AuthContext";
import { useCart } from "../features/cart/CartContext";

const emptyAddressForm = {
  label: "",
  recipientName: "",
  phoneNumber: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "India",
  isDefault: false
};

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, logout, updateUser } = useAuth();
  const { cart } = useCart();
  const { showToast } = useToast();
  const [addressForm, setAddressForm] = useState(emptyAddressForm);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressToDelete, setAddressToDelete] = useState<Address | null>(null);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [isAddressFormOpen, setIsAddressFormOpen] = useState(false);
  const [isDeletingAddress, setIsDeletingAddress] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isProfileSaving, setIsProfileSaving] = useState(false);
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [phone, setPhone] = useState("");
  const [search, setSearch] = useState("");

  const defaultAddress = useMemo(
    () => addresses.find((item) => item.isDefault) ?? addresses[0] ?? null,
    [addresses]
  );

  const loadProfile = async () => {
    setIsLoading(true);

    try {
      const profile = await api.getProfile();
      setFullName(profile.fullName);
      setAddresses(profile.addresses);
      setPhone((profile.addresses.find((item) => item.isDefault) ?? profile.addresses[0])?.phoneNumber ?? "");
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load profile.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProfile().catch(() => undefined);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  const resetAddressForm = () => {
    setAddressForm(emptyAddressForm);
    setEditingAddressId(null);
    setIsAddressFormOpen(false);
  };

  const startEditAddress = (address: Address) => {
    setEditingAddressId(address.id);
    setAddressForm({
      label: address.label,
      recipientName: address.recipientName,
      phoneNumber: address.phoneNumber,
      line1: address.line1,
      line2: address.line2 ?? "",
      city: address.city,
      state: address.state,
      postalCode: address.postalCode,
      country: address.country,
      isDefault: address.isDefault
    });
    setIsAddressFormOpen(true);
  };

  const handleProfileSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsProfileSaving(true);
    setMessage("");
    setError("");

    try {
      const profile = await api.updateProfile(fullName);

      if (defaultAddress && phone.trim() && phone.trim() !== defaultAddress.phoneNumber) {
        await api.updateAddress(defaultAddress.id, {
          label: defaultAddress.label,
          recipientName: defaultAddress.recipientName,
          phoneNumber: phone.trim(),
          line1: defaultAddress.line1,
          line2: defaultAddress.line2 ?? "",
          city: defaultAddress.city,
          state: defaultAddress.state,
          postalCode: defaultAddress.postalCode,
          country: defaultAddress.country,
          isDefault: defaultAddress.isDefault
        });
      }

      updateUser({
        ...(user as User),
        fullName: profile.fullName
      });

      await loadProfile();
      setMessage("Profile updated successfully.");
      showToast({
        title: "Profile updated",
        message: "Your account details were saved successfully.",
        tone: "success"
      });
    } catch (err) {
      const nextError = err instanceof Error ? err.message : "Unable to update profile.";
      setError(nextError);
      showToast({
        title: "Profile update failed",
        message: nextError,
        tone: "error"
      });
    } finally {
      setIsProfileSaving(false);
    }
  };

  const handleAddressSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSavingAddress(true);
    setMessage("");
    setError("");

    try {
      if (editingAddressId) {
        await api.updateAddress(editingAddressId, addressForm);
        showToast({
          title: "Address updated",
          message: "Saved address details were updated.",
          tone: "success"
        });
      } else {
        await api.createAddress(addressForm);
        showToast({
          title: "Address added",
          message: "New address is now ready for checkout.",
          tone: "success"
        });
      }

      resetAddressForm();
      await loadProfile();
    } catch (err) {
      const nextError = err instanceof Error ? err.message : "Unable to save address.";
      setError(nextError);
      showToast({
        title: "Address save failed",
        message: nextError,
        tone: "error"
      });
    } finally {
      setIsSavingAddress(false);
    }
  };

  const handleDeleteAddress = async () => {
    if (!addressToDelete) {
      return;
    }

    setIsDeletingAddress(true);

    try {
      await api.deleteAddress(addressToDelete.id);
      setAddressToDelete(null);
      await loadProfile();
      showToast({
        title: "Address deleted",
        message: "The saved address was removed.",
        tone: "success"
      });
    } catch (err) {
      showToast({
        title: "Delete failed",
        message: err instanceof Error ? err.message : "Unable to delete address.",
        tone: "error"
      });
    } finally {
      setIsDeletingAddress(false);
    }
  };

  const handleSetDefault = async (address: Address) => {
    try {
      await api.updateAddress(address.id, {
        label: address.label,
        recipientName: address.recipientName,
        phoneNumber: address.phoneNumber,
        line1: address.line1,
        line2: address.line2 ?? "",
        city: address.city,
        state: address.state,
        postalCode: address.postalCode,
        country: address.country,
        isDefault: true
      });
      await loadProfile();
      showToast({
        title: "Default address updated",
        message: `${address.label} is now your default address.`,
        tone: "success"
      });
    } catch (err) {
      showToast({
        title: "Unable to update default address",
        message: err instanceof Error ? err.message : "Please try again.",
        tone: "error"
      });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-3 text-slate-900 sm:p-4">
      <div className="mx-auto grid max-w-[1500px] gap-3 md:grid-cols-[220px_minmax(0,1fr)]">
        <Sidebar
          cartItems={cart.totalItems}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          onLogout={() => void handleLogout()}
          userName={user?.fullName ?? "Customer"}
        />

        <main className="grid min-w-0 gap-3">
          <Header
            onMenuClick={() => setIsSidebarOpen(true)}
            onSearchChange={setSearch}
            search={search}
            userName={user?.fullName ?? "Customer"}
          />

          <section className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-[0_14px_30px_rgba(15,23,42,0.05)] sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-semibold tracking-[-0.04em] text-slate-900">My Profile</h1>
                <p className="mt-1 text-sm text-slate-500">Manage your account details and saved addresses</p>
              </div>
              <span className="rounded-full bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700">
                Saved Addresses: {addresses.length}
              </span>
            </div>
          </section>

          {message ? (
            <section className="rounded-[24px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {message}
            </section>
          ) : null}

          {error ? (
            <section className="rounded-[24px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </section>
          ) : null}

          <section className="grid gap-3 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
            <form
              className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-[0_14px_30px_rgba(15,23,42,0.05)] sm:p-5"
              onSubmit={handleProfileSubmit}
            >
              <div className="grid gap-4">
                <div className="flex items-center gap-4">
                  <div className="grid h-14 w-14 place-items-center rounded-full bg-orange-500 text-lg font-semibold text-white">
                    {(fullName || user?.fullName || "C").charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-base font-semibold tracking-[-0.03em] text-slate-900">Account Details</h2>
                    <p className="mt-1 text-xs text-slate-500">Keep your customer profile details up to date</p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1.5 text-xs font-medium text-slate-600 sm:col-span-2">
                    Full Name
                    <input
                      className="h-10 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition focus:border-orange-300 focus:bg-white"
                      onChange={(event) => setFullName(event.target.value)}
                      type="text"
                      value={fullName}
                    />
                  </label>

                  <label className="grid gap-1.5 text-xs font-medium text-slate-600">
                    Email
                    <input
                      className="h-10 rounded-2xl border border-slate-200 bg-slate-100 px-3 text-sm text-slate-500 outline-none"
                      disabled
                      type="email"
                      value={user?.email ?? ""}
                    />
                  </label>

                  <label className="grid gap-1.5 text-xs font-medium text-slate-600">
                    Phone
                    <input
                      className="h-10 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition focus:border-orange-300 focus:bg-white"
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="Enter phone number"
                      type="tel"
                      value={phone}
                    />
                  </label>
                </div>

                <button
                  className="inline-flex h-10 w-fit items-center justify-center rounded-2xl bg-orange-500 px-4 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-300"
                  disabled={isProfileSaving || isLoading}
                  type="submit"
                >
                  {isProfileSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>

            <section className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-[0_14px_30px_rgba(15,23,42,0.05)] sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold tracking-[-0.03em] text-slate-900">Saved Addresses</h2>
                  <p className="mt-1 text-xs text-slate-500">Use saved addresses for faster checkout</p>
                </div>
                <button
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-2xl bg-orange-500 px-3.5 text-xs font-semibold text-white transition hover:bg-orange-600"
                  onClick={() => {
                    setAddressForm(emptyAddressForm);
                    setEditingAddressId(null);
                    setIsAddressFormOpen(true);
                  }}
                  type="button"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add New Address
                </button>
              </div>

              {isAddressFormOpen ? (
                <form className="mt-4 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4" onSubmit={handleAddressSubmit}>
                  <div className="flex items-center justify-between gap-3">
                    <strong className="text-sm text-slate-900">
                      {editingAddressId ? "Edit Address" : "Add Address"}
                    </strong>
                    <button
                      className="text-xs font-semibold text-slate-500 transition hover:text-slate-900"
                      onClick={resetAddressForm}
                      type="button"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      className="h-10 rounded-2xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-orange-300"
                      onChange={(event) => setAddressForm({ ...addressForm, label: event.target.value })}
                      placeholder="Label"
                      value={addressForm.label}
                    />
                    <input
                      className="h-10 rounded-2xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-orange-300"
                      onChange={(event) => setAddressForm({ ...addressForm, recipientName: event.target.value })}
                      placeholder="Full Name"
                      value={addressForm.recipientName}
                    />
                    <input
                      className="h-10 rounded-2xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-orange-300"
                      onChange={(event) => setAddressForm({ ...addressForm, phoneNumber: event.target.value })}
                      placeholder="Phone"
                      value={addressForm.phoneNumber}
                    />
                    <input
                      className="h-10 rounded-2xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-orange-300"
                      onChange={(event) => setAddressForm({ ...addressForm, city: event.target.value })}
                      placeholder="City"
                      value={addressForm.city}
                    />
                    <input
                      className="h-10 rounded-2xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-orange-300 sm:col-span-2"
                      onChange={(event) => setAddressForm({ ...addressForm, line1: event.target.value })}
                      placeholder="Address Line"
                      value={addressForm.line1}
                    />
                    <input
                      className="h-10 rounded-2xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-orange-300"
                      onChange={(event) => setAddressForm({ ...addressForm, state: event.target.value })}
                      placeholder="State"
                      value={addressForm.state}
                    />
                    <input
                      className="h-10 rounded-2xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-orange-300"
                      onChange={(event) => setAddressForm({ ...addressForm, postalCode: event.target.value })}
                      placeholder="Pincode"
                      value={addressForm.postalCode}
                    />
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
                    <input
                      checked={addressForm.isDefault}
                      onChange={(event) => setAddressForm({ ...addressForm, isDefault: event.target.checked })}
                      type="checkbox"
                    />
                    Set as default address
                  </label>

                  <div className="flex flex-wrap gap-2">
                    <button
                      className="inline-flex h-9 items-center justify-center rounded-2xl bg-orange-500 px-3.5 text-xs font-semibold text-white transition hover:bg-orange-600 disabled:bg-slate-300"
                      disabled={isSavingAddress || isLoading}
                      type="submit"
                    >
                      {isSavingAddress ? "Saving..." : "Save Address"}
                    </button>
                    <button
                      className="inline-flex h-9 items-center justify-center rounded-2xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                      onClick={resetAddressForm}
                      type="button"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : null}

              <div className="mt-4 grid gap-3">
                {isLoading ? (
                  Array.from({ length: 3 }).map((_, index) => (
                    <div className="h-[116px] animate-pulse rounded-2xl border border-slate-200 bg-slate-50" key={`address-skeleton-${index}`} />
                  ))
                ) : addresses.length > 0 ? (
                  addresses.map((address) => (
                    <article className="rounded-2xl border border-slate-200 bg-white p-4" key={address.id}>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="grid gap-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <strong className="text-sm font-semibold text-slate-900">{address.label}</strong>
                            {address.isDefault ? (
                              <span className="rounded-full bg-orange-50 px-2 py-1 text-[11px] font-semibold text-orange-700">
                                Default
                              </span>
                            ) : null}
                          </div>
                          <p className="text-sm text-slate-700">{address.recipientName}</p>
                          <p className="text-xs leading-5 text-slate-500">{address.formattedAddress}</p>
                          <p className="text-xs text-slate-500">{address.phoneNumber}</p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                            onClick={() => startEditAddress(address)}
                            type="button"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          {!address.isDefault ? (
                            <button
                              className="inline-flex h-8 items-center justify-center rounded-2xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                              onClick={() => void handleSetDefault(address)}
                              type="button"
                            >
                              Set Default
                            </button>
                          ) : null}
                          <button
                            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-2xl border border-rose-200 px-3 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
                            onClick={() => setAddressToDelete(address)}
                            type="button"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </div>
                    </article>
                  ))
                ) : (
                  <div className="grid min-h-[220px] place-items-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-10 text-center">
                    <div className="grid max-w-[280px] justify-items-center gap-3">
                      <div className="grid h-12 w-12 place-items-center rounded-full bg-orange-50 text-orange-600">
                        <MapPin className="h-5 w-5" />
                      </div>
                      <div className="grid gap-1">
                        <strong className="text-sm text-slate-900">No saved addresses yet</strong>
                        <span className="text-xs leading-5 text-slate-500">
                          Add your first address to make checkout faster.
                        </span>
                      </div>
                      <button
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-2xl bg-orange-500 px-3.5 text-xs font-semibold text-white transition hover:bg-orange-600"
                        onClick={() => setIsAddressFormOpen(true)}
                        type="button"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Address
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </section>
        </main>
      </div>

      <ConfirmDialog
        confirmLabel={isDeletingAddress ? "Deleting..." : "Delete address"}
        isOpen={addressToDelete !== null}
        isProcessing={isDeletingAddress}
        message={addressToDelete ? `${addressToDelete.label} will be removed from your saved addresses.` : ""}
        onCancel={() => {
          if (!isDeletingAddress) {
            setAddressToDelete(null);
          }
        }}
        onConfirm={handleDeleteAddress}
        title="Delete saved address?"
        tone="danger"
      />
    </div>
  );
}
