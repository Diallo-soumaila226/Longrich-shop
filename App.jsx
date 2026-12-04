import React, { useEffect, useMemo, useState } from 'react';
import {
  Search, ShoppingBag, Menu, X, Plus, Minus, Trash2, ShieldCheck,
  Truck, Headphones, Leaf, Star, Instagram, Facebook, MessageCircle,
  LayoutDashboard, Package, ClipboardList, LogOut, Pencil, RefreshCw
} from 'lucide-react';
import {
  supabaseReady, supabase, listProducts, submitOrder, adminSignIn,
  adminSignOut, saveProduct, deleteProduct, listOrders, setOrderStatus
} from './lib/supabase';

const WHATSAPP = (import.meta.env.VITE_WHATSAPP_NUMBER || '22670713314').replace(/\D/g, '');
const CATEGORIES = [
  'Toutes les catégories', 'Hygiène bucco-dentaire', 'Savons & hygiène corporelle',
  'Soins de la peau', 'Soins des cheveux', 'Nutrition & compléments',
  'Thés & boissons', 'Hygiène féminine & bébé', 'Maison & équipements', 'Bien-être & santé'
];
const DEMO = [
  { id: 'sample-1', name: 'Dentifrice au thé blanc', category: CATEGORIES[1], price: 0, description: 'Ajoutez ici la description officielle, le format, les ingrédients et les conseils d’utilisation confirmés.', image_url: '', active: true },
  { id: 'sample-2', name: 'Savon au charbon de bambou', category: CATEGORIES[2], price: 0, description: 'Informations détaillées à compléter à partir de l’étiquette et de la documentation fournisseur.', image_url: '', active: true },
  { id: 'sample-3', name: 'Lotion corporelle', category: CATEGORIES[3], price: 0, description: 'Référence, composition, format et mode d’emploi à confirmer avant publication.', image_url: '', active: true },
  { id: 'sample-4', name: 'Shampooing', category: CATEGORIES[4], price: 0, description: 'Fiche descriptive à compléter avec les données exactes du produit.', image_url: '', active: true }
];
const formatMoney = value => `${new Intl.NumberFormat('fr-FR').format(Number(value || 0))} FCFA`;

function ProductImage({ product }) {
  return product.image_url
    ? <img className="product-image" src={product.image_url} alt={product.name} loading="lazy" />
    : <div className="product-placeholder"><Leaf size={34}/><span>Photo produit à ajouter</span></div>;
}

export default function App() {
  const [products, setProducts] = useState(DEMO);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [customer, setCustomer] = useState({ name: '', phone: '', address: '' });
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [adminMode, setAdminMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminTab, setAdminTab] = useState('products');
  const [adminProducts, setAdminProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const emptyDraft = { name: '', category: CATEGORIES[1], price: '', description: '', image_url: '', active: true };
  const [draft, setDraft] = useState(emptyDraft);

  async function refreshProducts() {
    if (!supabaseReady) return;
    const rows = await listProducts();
    setProducts(rows);
  }

  useEffect(() => {
    if (!supabaseReady) return;
    refreshProducts().catch(error => setNotice(`Catalogue : ${error.message}`));
  }, []);

  const visibleProducts = useMemo(() => products.filter(product => {
    const matchesCategory = category === CATEGORIES[0] || product.category === category;
    const query = `${product.name} ${product.description || ''}`.toLocaleLowerCase('fr');
    return matchesCategory && query.includes(search.toLocaleLowerCase('fr'));
  }), [products, category, search]);

  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  function addToCart(product) {
    if (!Number(product.price) || Number(product.price) < 1) {
      setNotice('Ce produit est en attente de prix confirmé. Il ne peut pas encore être commandé.');
      return;
    }
    setCart(current => {
      const existing = current.find(item => item.id === product.id);
      return existing
        ? current.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item)
        : [...current, { id: product.id, name: product.name, price: Number(product.price), quantity: 1 }];
    });
    setNotice('Produit ajouté au panier.');
  }

  function updateQuantity(id, delta) {
    setCart(current => current.map(item => item.id === id
      ? { ...item, quantity: item.quantity + delta } : item
    ).filter(item => item.quantity > 0));
  }

  async function sendOrder() {
    if (!customer.name.trim() || !customer.phone.trim() || !customer.address.trim()) {
      setNotice('Veuillez renseigner le nom, le téléphone et l’adresse de livraison.');
      return;
    }
    if (!cart.length) return;
    setBusy(true);
    const items = cart.map(item => ({ product_id: item.id, name: item.name, quantity: item.quantity, unit_price: item.price }));
    let savedOrderId = null;
    try {
      const result = await submitOrder({ customer, items, total });
      if (result.saved) savedOrderId = result.id;
    } catch (error) {
      setNotice(`WhatsApp va s’ouvrir. Enregistrement Supabase non effectué : ${error.message}`);
    }
    const recap = cart.map(item => `- ${item.name} x ${item.quantity} : ${formatMoney(item.price * item.quantity)}`).join('\\n');
    const message = `Bonjour, je souhaite commander chez Longrich Shop.\\n\\n${recap}\\n\\nTotal des produits : ${formatMoney(total)}\\nNom : ${customer.name}\\nTéléphone : ${customer.phone}\\nAdresse : ${customer.address}\\n\\nMerci de confirmer la disponibilité, les frais et le délai de livraison.${savedOrderId ? `\\nRéférence : ${savedOrderId}` : ''}`;
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    setCart([]);
    setCartOpen(false);
    setBusy(false);
  }

  async function loadAdminData() {
    const [p, o] = await Promise.all([listProducts({ includeInactive: true }), listOrders()]);
    setAdminProducts(p);
    setOrders(o);
  }

  async function loginAdmin(event) {
    event.preventDefault();
    try {
      await adminSignIn(email, password);
      setAdminMode(true);
      await loadAdminData();
      setNotice('Session administrateur ouverte.');
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function logoutAdmin() {
    await adminSignOut();
    setAdminMode(false);
    setAdminProducts([]);
    setOrders([]);
  }

  async function submitProduct(event) {
    event.preventDefault();
    try {
      await saveProduct({ ...draft, id: editingId });
      setDraft(emptyDraft);
      setEditingId(null);
      await loadAdminData();
      await refreshProducts();
      setNotice('Produit enregistré avec succès.');
    } catch (error) {
      setNotice(error.message);
    }
  }

  function editProduct(product) {
    setEditingId(product.id);
    setDraft({
      name: product.name, category: product.category, price: String(product.price),
      description: product.description || '', image_url: product.image_url || '', active: product.active
    });
    setAdminTab('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function removeProduct(id) {
    if (!window.confirm('Confirmer la suppression de ce produit ?')) return;
    try {
      await deleteProduct(id);
      await loadAdminData();
      await refreshProducts();
      setNotice('Produit supprimé.');
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function changeStatus(id, status) {
    try {
      await setOrderStatus(id, status);
      await loadAdminData();
    } catch (error) {
      setNotice(error.message);
    }
  }

  return <div className="site-shell">
    <div className="announcement">
      <span><Truck size={15}/> Livraison selon zone et disponibilité</span>
      <span><ShieldCheck size={15}/> Commandes suivies</span>
      <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer"><Headphones size={15}/> Assistance WhatsApp</a>
    </div>

    <header className="header">
      <a className="brand" href="#accueil" aria-label="Longrich Shop accueil">
        <span className="brand-icon"><Leaf size={27}/></span>
        <span><strong>LONGRICH</strong><small>SHOP • BEAUTÉ & BIEN-ÊTRE</small></span>
      </a>
      <form className="searchbar" onSubmit={event => event.preventDefault()}>
        <Search size={18}/>
        <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Rechercher un produit..." aria-label="Rechercher un produit"/>
      </form>
      <div className="header-actions">
        <a className="whatsapp-link" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer"><MessageCircle size={19}/> <span>Commander<br/><b>+226 70 71 33 14</b></span></a>
        <button className="cart-button" onClick={() => setCartOpen(true)} aria-label="Ouvrir le panier"><ShoppingBag/><span>{itemCount}</span></button>
        <button className="menu-toggle" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Menu">{mobileMenu ? <X/> : <Menu/>}</button>
      </div>
    </header>

    <nav className={`nav ${mobileMenu ? 'nav-open' : ''}`}>
      <a href="#accueil" onClick={() => setMobileMenu(false)}>Accueil</a>
      <a href="#catalogue" onClick={() => setMobileMenu(false)}>Catalogue</a>
      <a href="#avantages" onClick={() => setMobileMenu(false)}>Nos services</a>
      <a href="#contact" onClick={() => setMobileMenu(false)}>Contact</a>
      <button onClick={() => { setAdminMode(false); document.getElementById('admin')?.scrollIntoView({ behavior: 'smooth' }); setMobileMenu(false); }}>Administration</button>
    </nav>

    <main>
      <section className="hero" id="accueil">
        <div className="hero-copy">
          <span className="eyebrow">VOTRE UNIVERS BEAUTÉ & BIEN-ÊTRE</span>
          <h1>Une vie meilleure commence par <em>vos choix.</em></h1>
          <p>Explorez notre sélection de produits Longrich et contactez-nous simplement pour préparer votre commande.</p>
          <div className="hero-points"><span>✓ Sélection à découvrir</span><span>✓ Conseils et informations</span><span>✓ Contact direct</span></div>
          <a className="gold-button" href="#catalogue">Découvrir le catalogue <span>→</span></a>
        </div>
        <div className="hero-visual">
          <img src="/images/longrich-platform-visual.png" alt="Aperçu visuel de la boutique Longrich Shop"/>
          <div className="visual-caption">Une boutique pensée pour vous</div>
        </div>
      </section>

      <section className="service-strip" id="avantages">
        <div><Truck/><span><b>Livraison</b><small>Conditions à confirmer</small></span></div>
        <div><ShieldCheck/><span><b>Commande suivie</b><small>Récapitulatif WhatsApp</small></span></div>
        <div><Headphones/><span><b>Contact direct</b><small>Échange avec notre équipe</small></span></div>
        <div><Leaf/><span><b>Informations claires</b><small>Fiches produits détaillées</small></span></div>
      </section>

      <section className="catalog-section" id="catalogue">
        <div className="section-heading">
          <div><span className="eyebrow">LA SÉLECTION</span><h2>Notre catalogue</h2><p>Choisissez une catégorie ou recherchez un produit.</p></div>
          <span className="result-count">{visibleProducts.length} produit(s)</span>
        </div>
        <div className="category-row">
          {CATEGORIES.map(item => <button key={item} className={category === item ? 'category active' : 'category'} onClick={() => setCategory(item)}>{item}</button>)}
        </div>
        {notice && <div className="notice" role="status"><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Fermer"><X size={16}/></button></div>}
        {!supabaseReady && <div className="setup-hint">Mode aperçu : connectez Supabase et ajoutez vos références réelles pour publier le catalogue. Les fiches ci-dessous sont des exemples non tarifés.</div>}
        {visibleProducts.length === 0
          ? <div className="empty-state"><Package size={36}/><h3>Aucun produit trouvé</h3><p>Essayez une autre recherche ou catégorie.</p></div>
          : <div className="product-grid">
            {visibleProducts.map(product => <article className="product-card" key={product.id}>
              <div className="product-photo"><ProductImage product={product}/>{product.price > 0 && <span className="available-tag">Prix renseigné</span>}</div>
              <div className="product-info"><span className="product-category">{product.category}</span><h3>{product.name}</h3><p>{product.description || 'Description à venir.'}</p>
                <div className="product-bottom"><strong>{product.price > 0 ? formatMoney(product.price) : 'Prix à confirmer'}</strong><button onClick={() => addToCart(product)} disabled={!product.price}><Plus size={16}/> Ajouter</button></div>
              </div>
            </article>)}
          </div>}
      </section>

      <section className="contact-banner" id="contact">
        <div><span className="eyebrow">UNE QUESTION ?</span><h2>Parlons de votre commande.</h2><p>Écrivez-nous pour vérifier le stock, les tarifs et les conditions de livraison.</p></div>
        <a href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Bonjour, je souhaite avoir des informations sur vos produits.')}`} target="_blank" rel="noreferrer"><MessageCircle/> Écrire sur WhatsApp</a>
      </section>
    </main>

    <footer className="footer">
      <a className="brand footer-brand" href="#accueil"><span className="brand-icon"><Leaf/></span><span><strong>LONGRICH</strong><small>SHOP</small></span></a>
      <p>Boutique indépendante. Les marques et produits restent la propriété de leurs détenteurs respectifs.</p>
      <span>© {new Date().getFullYear()} Longrich Shop</span>
    </footer>

    {cartOpen && <div className="drawer-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setCartOpen(false); }}>
      <aside className="cart-drawer">
        <div className="drawer-heading"><div><span className="eyebrow">VOTRE SÉLECTION</span><h2>Mon panier ({itemCount})</h2></div><button onClick={() => setCartOpen(false)} aria-label="Fermer"><X/></button></div>
        {cart.length === 0 ? <div className="empty-state"><ShoppingBag size={38}/><h3>Votre panier est vide</h3><p>Ajoutez des produits du catalogue.</p></div> : <>
          <div className="cart-lines">{cart.map(item => <div className="cart-line" key={item.id}><div><b>{item.name}</b><small>{formatMoney(item.price)} / unité</small><div className="quantity"><button onClick={() => updateQuantity(item.id,-1)}><Minus size={14}/></button><span>{item.quantity}</span><button onClick={() => updateQuantity(item.id,1)}><Plus size={14}/></button></div></div><strong>{formatMoney(item.price*item.quantity)}</strong><button className="remove" onClick={() => setCart(current => current.filter(x => x.id !== item.id))} aria-label="Supprimer"><Trash2 size={16}/></button></div>)}</div>
          <div className="checkout"><div className="total-row"><span>Total produits</span><b>{formatMoney(total)}</b></div><p>Les frais et délais de livraison seront confirmés par WhatsApp.</p>
            <label>Nom complet<input value={customer.name} onChange={e => setCustomer({...customer,name:e.target.value})} placeholder="Votre nom"/></label>
            <label>Téléphone<input value={customer.phone} onChange={e => setCustomer({...customer,phone:e.target.value})} placeholder="+226 ..."/></label>
            <label>Adresse de livraison<textarea value={customer.address} onChange={e => setCustomer({...customer,address:e.target.value})} placeholder="Ville, quartier, indications"/></label>
            <button className="checkout-button" disabled={busy} onClick={sendOrder}>{busy ? 'Préparation...' : 'Envoyer la commande sur WhatsApp'}</button>
          </div>
        </>}
      </aside>
    </div>}

    <section className="admin-section" id="admin">
      <div className="admin-intro"><span className="eyebrow">GESTION PRIVÉE</span><h2>Espace administrateur</h2><p>Connectez-vous avec un compte Supabase auquel le rôle admin a été attribué.</p></div>
      {!adminMode ? <form className="admin-login" onSubmit={loginAdmin}>
        <label>Email administrateur<input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@exemple.com"/></label>
        <label>Mot de passe<input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Mot de passe"/></label>
        <button className="primary-button" disabled={!supabaseReady}>Connexion sécurisée</button>
        {!supabaseReady && <small>Configurez les variables Supabase pour activer l’administration.</small>}
      </form> : <div className="admin-panel">
        <div className="admin-toolbar"><button className={adminTab==='products'?'selected':''} onClick={() => setAdminTab('products')}><Package size={16}/> Produits</button><button className={adminTab==='orders'?'selected':''} onClick={() => setAdminTab('orders')}><ClipboardList size={16}/> Commandes</button><button onClick={() => loadAdminData()}><RefreshCw size={16}/> Actualiser</button><button onClick={logoutAdmin}><LogOut size={16}/> Déconnexion</button></div>
        {adminTab==='products' ? <div className="admin-content">
          <form className="product-form" onSubmit={submitProduct}><h3>{editingId?'Modifier le produit':'Ajouter un produit'}</h3>
            <label>Nom<input required value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
            <label>Catégorie<select value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}>{CATEGORIES.slice(1).map(c=><option key={c}>{c}</option>)}</select></label>
            <label>Prix (FCFA)<input required type="number" min="1" value={draft.price} onChange={e=>setDraft({...draft,price:e.target.value})}/></label>
            <label>URL de l’image<input type="url" value={draft.image_url} onChange={e=>setDraft({...draft,image_url:e.target.value})} placeholder="https://..."/></label>
            <label className="full-field">Description<textarea value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/></label>
            <label className="check-label"><input type="checkbox" checked={draft.active} onChange={e=>setDraft({...draft,active:e.target.checked})}/> Produit visible</label>
            <div className="form-actions"><button className="primary-button">{editingId?'Enregistrer les changements':'Ajouter au catalogue'}</button>{editingId&&<button type="button" className="light-button" onClick={()=>{setEditingId(null);setDraft(emptyDraft);}}>Annuler</button>}</div>
          </form>
          <div className="admin-list"><h3>Produits ({adminProducts.length})</h3>{adminProducts.map(p=><div className="admin-row" key={p.id}><span><b>{p.name}</b><small>{formatMoney(p.price)} · {p.active?'Visible':'Masqué'}</small></span><button onClick={()=>editProduct(p)} aria-label="Modifier"><Pencil size={16}/></button><button onClick={()=>removeProduct(p.id)} aria-label="Supprimer"><Trash2 size={16}/></button></div>)}</div>
        </div> : <div className="admin-list"><h3>Commandes ({orders.length})</h3>{orders.length===0?<p>Aucune commande enregistrée.</p>:orders.map(order=><div className="order-row" key={order.id}><div><b>{order.customer_name}</b><small>{order.phone} · {order.delivery_address}</small><small>{(order.items||[]).map(i=>`${i.name} × ${i.quantity}`).join(', ')}</small></div><strong>{formatMoney(order.total_amount)}</strong><select value={order.status} onChange={e=>changeStatus(order.id,e.target.value)}><option value="pending">En attente</option><option value="confirmed">Confirmée</option><option value="preparing">En préparation</option><option value="shipped">Expédiée</option><option value="delivered">Livrée</option><option value="cancelled">Annulée</option></select></div>)}</div>}
      </div>}
    </section>
  </div>;
}