import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabaseReady = Boolean(url && anon && !url.includes('VOTRE-PROJET'));
export const supabase = supabaseReady ? createClient(url, anon) : null;

export async function listProducts({ includeInactive = false } = {}) {
  if (!supabase) return [];
  let query = supabase.from('products').select('*').order('created_at', { ascending: false });
  if (!includeInactive) query = query.eq('active', true);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function submitOrder({ customer, items, total }) {
  if (!supabase) return { saved: false };
  const { data, error } = await supabase.from('orders').insert({
    customer_name: customer.name.trim(),
    phone: customer.phone.trim(),
    delivery_address: customer.address.trim(),
    items,
    total_amount: total,
    status: 'pending'
  }).select('id').single();
  if (error) throw error;
  return { saved: true, id: data.id };
}

export async function adminSignIn(email, password) {
  if (!supabase) throw new Error('Configurez Supabase dans .env.local avant la connexion.');
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  const { data: role, error: roleError } = await supabase.from('user_roles')
    .select('role').eq('user_id', data.user.id).maybeSingle();
  if (roleError || role?.role !== 'admin') {
    await supabase.auth.signOut();
    throw new Error("Ce compte n'a pas le rôle administrateur.");
  }
  return data.user;
}

export async function adminSignOut() {
  if (supabase) await supabase.auth.signOut();
}

export async function saveProduct(product) {
  if (!supabase) throw new Error('Supabase non configuré.');
  const payload = {
    name: product.name.trim(),
    category: product.category,
    description: product.description.trim(),
    price: Number(product.price),
    image_url: product.image_url?.trim() || null,
    active: Boolean(product.active)
  };
  const request = product.id
    ? supabase.from('products').update(payload).eq('id', product.id)
    : supabase.from('products').insert(payload);
  const { error } = await request;
  if (error) throw error;
}

export async function deleteProduct(id) {
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw error;
}

export async function listOrders() {
  const { data, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function setOrderStatus(id, status) {
  const { error } = await supabase.from('orders').update({ status }).eq('id', id);
  if (error) throw error;
}