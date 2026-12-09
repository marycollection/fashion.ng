var SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxhAyaXRTbN9_Oqp49BBwDBGSK9Hxh7F0ZORsJZ9SQcg9G5UDmuL4Uqt6EjT2YkSTDTGQ/exec";
var lastPage = "landing";
var currentUser = null;
var currentCEO = null;
var cart = [];
var currentCategory = "All";
var adverts = [];
var products = [];
var advertIndex = 0;
var advertTimer = null;
var latestTimer = null;
var CATEGORIES = ["Bags","Shoes","Dress","Suit","Hairs","T-shirt","Long sleeve shirt","Ankara wrapper"];

function esc(s) {
  return String(s || "").replace(/&/g, "&amp;");
}
function showToast(m) {
  var t = document.getElementById("toast");
  t.innerText = m;
  t.style.display = "block";
  setTimeout(function() { t.style.display = "none"; }, 3000);
}
function isNotConnected() {
  return SCRIPT_URL.indexOf("YOUR_ID") !== -1;
}
function api(action, params) {
  return fetch(SCRIPT_URL + "?action=" + action + "&" + (params || ""))
    .then(function(r) { return r.json(); })
    .catch(function() { return { data: [] }; });
}
function apiPost(action, obj) {
  obj = obj || {};
  obj.action = action;
  return fetch(SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(obj)
  }).then(function(r) { return r.json(); });
}
function go(id) {
  if (!id) return;
  var pages = document.querySelectorAll(".page");
  for (var i = 0; i < pages.length; i++) {
    pages[i].classList.remove("active");
  }
  var t = document.getElementById(id);
  if (t) {
    t.classList.add("active");
  }
  window.scrollTo(0, 0);
}
function goBack() {
  go(lastPage);
}
function showDynamic(html) {
  var cur = document.querySelector(".page.active");
  lastPage = cur ? cur.id : "landing";
  var pages = document.querySelectorAll(".page");
  for (var i = 0; i < pages.length; i++) {
    pages[i].classList.remove("active");
  }
  document.getElementById("dynamic").classList.add("active");
  document.getElementById("dynamicBox").innerHTML = html;
  window.scrollTo(0, 0);
}
function fixImg(u) {
  if (!u) {
    return "logo.png";
  }
  if (String(u).indexOf("drive.google.com") !== -1) {
    var m = String(u).match(/[?&]id=([^&]+)/);
    if (m) {
      return "https://drive.google.com/thumbnail?id=" + m[1] + "&sz=w800";
    }
    var m2 = String(u).match(/\/d\/([^\/]+)/);
    if (m2) {
      return "https://drive.google.com/thumbnail?id=" + m2[1] + "&sz=w800";
    }
  }
  return u;
}
function uploadFile(file, cb) {
  var reader = new FileReader();
  reader.onload = function(ev) {
    var parts = ev.target.result.split(",");
    var b64 = parts[1];
    apiPost("uploadImage", { name: file.name, data: b64, mime: file.type })
      .then(function(up) {
        if (up && up.status === "ok") {
          cb(up.url);
        } else {
          cb("");
        }
      })
      .catch(function() { cb(""); });
  };
  reader.readAsDataURL(file);
}
function logout() {
  if (!confirm("Logout?")) {
    return;
  }
  currentUser = null;
  currentCEO = null;
  cart = [];
  updateCartCount();
  document.getElementById("logoutBtnTop").style.display = "none";
  document.getElementById("memberWelcome").innerText = "Fashion • Bags • Shoes • Dress";
  document.getElementById("greetName").innerText = "MARY'S COLLECTIONS";
  go("landing");
  showToast("SUCCESSFUL! Logged out");
}
function requireLogin() {
  go("landing");
  showToast("Login to shop");
  document.getElementById("loginEmail").focus();
}
window.addEventListener("load", function() {
  loadInitialProducts();
});
function loadInitialProducts() {
  if (isNotConnected()) {
    products = [
      { id: "1", img: "logo.png", price: "25000", cat: "Bags", sold: "NO" },
      { id: "2", img: "logo.png", price: "35000", cat: "Dress", sold: "NO" },
      { id: "3", img: "logo.png", price: "45000", cat: "Shoes", sold: "NO" },
      { id: "4", img: "logo.png", price: "30000", cat: "Hairs", sold: "NO" },
      { id: "5", img: "logo.png", price: "20000", cat: "T-shirt", sold: "NO" },
      { id: "6", img: "logo.png", price: "50000", cat: "Suit", sold: "NO" },
      { id: "7", img: "logo.png", price: "28000", cat: "Long sleeve shirt", sold: "NO" },
      { id: "8", img: "logo.png", price: "22000", cat: "Ankara wrapper", sold: "NO" }
    ];
    renderCategoryPhotos();
    renderLandingLatest();
    return;
  }
  api("getProducts").then(function(j) {
    products = j.data || [];
    renderCategoryPhotos();
    renderLandingLatest();
  });
}
function renderCategoryPhotos() {
  var grid = document.getElementById("catPhotoGrid");
  if (!grid) {
    return;
  }
  var html = "";
  for (var i = 0; i < CATEGORIES.length; i++) {
    var cat = CATEGORIES[i];
    var found = null;
    for (var k = products.length - 1; k >= 0; k--) {
      if (products[k].cat === cat) {
        found = products[k];
        break;
      }
    }
    var img = found ? fixImg(found.img) : "logo.png";
    var priceTag = found ? '<div class="catPrice">₦' + Number(found.price || 0).toLocaleString() + '</div>' : '<div class="catPrice">NEW</div>';
    var soldTag = (found && (found.sold === "YES" || found.sold === "SOLD")) ? '<div class="catSold">SOLD</div>' : "";
    html += '<div class="catPhotoCard" onclick="openCategory(\'' + cat + '\')">' + priceTag + soldTag + '<img src="' + img + '" alt="' + esc(cat) + '"><div class="catLabel">' + esc(cat) + ' • login and shop</div></div>';
  }
  grid.innerHTML = html;
}
function renderLandingLatest() {
  var box = document.getElementById("landingLatest");
  if (!box) {
    return;
  }
  var latest = products.slice(-6).reverse();
  var html = "";
  for (var i = 0; i < latest.length; i++) {
    html += productCard(latest[i]);
  }
  box.innerHTML = html || "<p>No products yet - CEO will upload.</p>";
}
function openCategory(cat) {
  currentCategory = cat;
  if (!currentUser) {
    go("landing");
    showToast("Login first to see " + cat);
    document.getElementById("loginEmail").focus();
    return;
  }
  goMain("collection", cat);
}
function showCreateAccount() {
  document.getElementById("authBox").innerHTML = '<div class="card" style="background:#FDF2F8"><h3>✨ CREATE ACCOUNT</h3><input id="regEmail" placeholder="📧 Email *"><input id="regPass" type="password" placeholder="🔑 Password *"><input id="regPass2" type="password" placeholder="🔑 Confirm Password *"><button class="btnGold full" type="button" onclick="doCreateAccount()">✅ CREATE ACCOUNT</button></div>';
}
function doCreateAccount() {
  var email = document.getElementById("regEmail").value.trim();
  var p1 = document.getElementById("regPass").value;
  var p2 = document.getElementById("regPass2").value;
  if (!email || !p1 || !p2) {
    alert("Fill all fields");
    return;
  }
  if (p1 !== p2) {
    alert("Passwords do not match");
    return;
  }
  if (isNotConnected()) {
    alert("SUCCESSFUL! Account Created - Now Login");
    document.getElementById("authBox").innerHTML = "";
    document.getElementById("loginEmail").value = email;
    return;
  }
  apiPost("createAccount", { email: email, pass: p1 }).then(function(j) {
    if (j.status === "exists") {
      alert("This email already has account - Login");
      return;
    }
    showToast("SUCCESSFUL! Account Created");
    alert("SUCCESSFUL! Account Created - Now Login with your email and password");
    document.getElementById("authBox").innerHTML = "";
    document.getElementById("loginEmail").value = email;
  });
}
function showForgot() {
  document.getElementById("authBox").innerHTML = '<div class="card" style="background:#FFFBEB"><h3>🔑 FORGOT PASSWORD</h3><input id="fpEmail" placeholder="📧 Your Email *"><input id="fpNew" type="password" placeholder="🔑 New Password *"><button class="btnGold full" type="button" onclick="doForgot()">💾 RESET PASSWORD</button></div>';
}
function doForgot() {
  var email = document.getElementById("fpEmail").value.trim();
  var np = document.getElementById("fpNew").value;
  if (!email || !np) {
    alert("Fill email and new password");
    return;
  }
  if (isNotConnected()) {
    alert("SUCCESSFUL! Password Reset - Now Login");
    document.getElementById("authBox").innerHTML = "";
    return;
  }
  apiPost("forgotPassword", { email: email, newPass: np }).then(function(j) {
    if (j.status === "ok") {
      showToast("SUCCESSFUL! Password Reset");
      alert("SUCCESSFUL! Password Reset - Now Login");
      document.getElementById("authBox").innerHTML = "";
    } else {
      alert("Email not found - Create Account first");
    }
  });
}
function customerLogin() {
  var email = document.getElementById("loginEmail").value.trim();
  var pass = document.getElementById("loginPass").value;
  if (!email || !pass) {
    alert("Enter email and password");
    return;
  }
  if (isNotConnected()) {
    currentUser = { email: email };
    document.getElementById("logoutBtnTop").style.display = "flex";
    document.getElementById("memberWelcome").innerText = "Welcome, " + email;
    showToast("SUCCESSFUL! Welcome");
    goMain("home");
    return;
  }
  apiPost("customerLogin", { email: email, pass: pass }).then(function(j) {
    if (!j || !j.valid) {
      alert("Wrong Email or Password - Create Account or Forgot Password");
      return;
    }
    currentUser = { email: email };
    document.getElementById("logoutBtnTop").style.display = "flex";
    document.getElementById("memberWelcome").innerText = "Welcome, " + email;
    showToast("SUCCESSFUL! Welcome");
    goMain("home");
  });
}
function goMain(page, cat) {
  if (!currentUser && page !== "ceoLogin") {
    go("landing");
    showToast("Login first to enter");
    return;
  }
  if (page === "ceoLogin") {
    go("ceoLoginPage");
    return;
  }
  go("mainApp");
  if (page === "home") {
    renderHome();
  }
  if (page === "about") {
    renderAbout();
  }
  if (page === "advertInfo") {
    renderAdvertInfo();
  }
  if (page === "collection") {
    renderCollection(cat || "All");
  }
  if (page === "track") {
    renderTrack();
  }
}
function renderHome() {
  var box = document.getElementById("mainContent");
  box.innerHTML = '<div class="card"><h3>📢 ADVERT - Tap Image To Open</h3><div id="advertBox"><p>Loading adverts...</p></div><div class="advertDots" id="advertDots"></div><p style="font-size:11px;color:#64748B"></p></div>' +
    '<div class="card"><h3> LATEST  Executive Collections</h3><div id="latestHome" class="gridAuto"><p>Loading...</p></div><button class="btnGold full" type="button" onclick="goMain(\'collection\')">👗 SEE ALL EXECUTIVE COLLECTION</button></div>';
  loadAdverts();
  loadProductsForHome();
}
function loadAdverts() {
  if (isNotConnected()) {
    adverts = [{ title: "MARY'S COLLECTIONS - New Ankara Just Arrived!", img: "logo.png", url: "" }];
    showAdvert();
    return;
  }
  api("getAdverts").then(function(j) {
    adverts = j.data || [];
    if (!adverts.length) {
      adverts = [{ title: "MARY'S COLLECTIONS - New Arrivals", img: "logo.png", url: "" }];
    }
    showAdvert();
  });
}
function showAdvert() {
  var box = document.getElementById("advertBox");
  if (!box) {
    return;
  }
  var ad = adverts[advertIndex % adverts.length];
  var img = fixImg(ad.img);
  box.innerHTML = '<div class="advertBox"><img src="' + img + '" onclick="openAdvert()"><div class="advertTitle">📢 ' + esc(ad.title) + '</div></div>';
  var dots = document.getElementById("advertDots");
  if (dots) {
    var d = "";
    for (var i = 0; i < adverts.length; i++) {
      d += '<span class="' + (i === (advertIndex % adverts.length) ? "on" : "") + '"></span>';
    }
    dots.innerHTML = d;
  }
  if (advertTimer) {
    clearInterval(advertTimer);
  }
  advertTimer = setInterval(function() {
    advertIndex++;
    showAdvert();
  }, 30000);
}
function openAdvert() {
  var ad = adverts[advertIndex % adverts.length];
  if (ad && ad.url) {
    window.open(ad.url, "_blank");
  } else {
    showToast("Advert - MARY'S COLLECTIONS");
  }
}
function loadProductsForHome() {
  if (isNotConnected()) {
    showLatestHome();
    return;
  }
  api("getProducts").then(function(j) {
    products = j.data || [];
    showLatestHome();
    renderCategoryPhotos();
  });
}
function showLatestHome() {
  var box = document.getElementById("latestHome");
  if (!box) {
    return;
  }
  var latest = products.slice(-5).reverse();
  if (!latest.length) {
    box.innerHTML = "<p>No products yet - CEO will upload.</p>";
    return;
  }
  var html = "";
  for (var i = 0; i < latest.length; i++) {
    html += productCard(latest[i]);
  }
  box.innerHTML = html;
  if (latestTimer) {
    clearInterval(latestTimer);
  }
  latestTimer = setInterval(function() {
    var first = latest.shift();
    latest.push(first);
    var box2 = document.getElementById("latestHome");
    if (!box2) {
      clearInterval(latestTimer);
      return;
    }
    var h2 = "";
    for (var k = 0; k < latest.length; k++) {
      h2 += productCard(latest[k]);
    }
    box2.innerHTML = h2;
  }, 5000);
}
function renderAbout() {
  var box = document.getElementById("mainContent");
  box.innerHTML = '<div class="card"><h3> ABOUT US - MARY\'S COLLECTIONS</h3><img src="m001.jpg" class="founderImg" onerror="this.src=\'m001.png\'"><p><b>Our Founder - Mary</b></p><p style="line-height:1.8;margin-top:10px">MARY\'S COLLECTIONS started as a Fashion Designer shop with love for beautiful fashion.<br><br>Mary started sewing from a small shop, making Dress, Ankara Wrapper, Suit and beautiful styles for women and men. Because customers loved her work, she grew into Bags, Shoes, Hairs, T-shirt and Long Sleeve Shirts.<br><br>Today MARY\'S COLLECTIONS is a trusted fashion home - quality, affordable, beautiful and delivered to you.<br><br>Thank you for choosing Mary\'s Collections. We make you look beautiful, confident and elegant.</p><p style="margin-top:10px"><b>📞 For Advert: 07030501498</b></p></div>';
}
function renderAdvertInfo() {
  var box = document.getElementById("mainContent");
  box.innerHTML = '<div class="card"><h3>📢 ADVERT PLACEMENT</h3><p style="line-height:1.8">For advert placement please call <b>07030501498</b><br><br>Thank you for choosing Mary Collections.</p><a href="https://wa.me/2347030501498?text=Hello%20Mary%20Collections%20I%20want%20to%20join%20group%20for%20advert" target="_blank"><button class="btnGreen full" type="button">💬 WHATSAPP - JOIN GROUP</button></a><a href="tel:07030501498"><button class="btnGold full" type="button">📞 CALL 07030501498</button></a></div>';
}
function renderCollection(filterCat) {
  currentCategory = filterCat || "All";
  var box = document.getElementById("mainContent");
  box.innerHTML = '<div class="card"><h3>👗 EXECUTIVES COLLECTION</h3><p>Filter: <b>' + esc(currentCategory) + '</b></p><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px"><button class="btnLight" type="button" onclick="renderCollection(\'All\')">All</button><button class="btnLight" type="button" onclick="renderCollection(\'Bags\')">Bags</button><button class="btnLight" type="button" onclick="renderCollection(\'Shoes\')">Shoes</button><button class="btnLight" type="button" onclick="renderCollection(\'Dress\')">Dress</button><button class="btnLight" type="button" onclick="renderCollection(\'Suit\')">Suit</button><button class="btnLight" type="button" onclick="renderCollection(\'Hairs\')">Hairs</button><button class="btnLight" type="button" onclick="renderCollection(\'T-shirt\')">T-shirt</button><button class="btnLight" type="button" onclick="renderCollection(\'Long sleeve shirt\')">Long Sleeve</button><button class="btnLight" type="button" onclick="renderCollection(\'Ankara wrapper\')">Ankara</button></div><div id="collectionGrid" class="gridAuto" style="margin-top:12px"><p>Loading...</p></div></div>';
  if (isNotConnected()) {
    showCollectionGrid();
    return;
  }
  api("getProducts").then(function(j) {
    products = j.data || [];
    showCollectionGrid();
  });
}
function showCollectionGrid() {
  var grid = document.getElementById("collectionGrid");
  if (!grid) {
    return;
  }
  var list = products;
  if (currentCategory !== "All") {
    list = products.filter(function(p) { return p.cat === currentCategory; });
  }
  var html = "";
  for (var i = 0; i < list.length; i++) {
    html += productCard(list[i]);
  }
  grid.innerHTML = html || "<p>No products in this category yet.</p>";
}
function productCard(p) {
  var sold = (p.sold === "YES" || p.sold === "SOLD");
  var badge = sold ? '<div class="soldBadge">SOLD</div>' : "";
  var btn = sold ? '<button class="btnLight full" type="button" disabled>❌ SOLD OUT</button>' : '<button class="btnGold full" type="button" onclick="addToCart(\'' + p.id + '\')">🛒 BUY - ₦' + Number(p.price || 0).toLocaleString() + '</button>';
  return '<div class="prod">' + badge + '<img src="' + fixImg(p.img) + '" onclick="openViewer(\'' + fixImg(p.img) + '\')"><div class="prodBody"><b>' + esc(p.cat) + '</b><div class="price">₦' + Number(p.price || 0).toLocaleString() + '</div>' + btn + '</div></div>';
}
function openViewer(src) {
  var v = document.getElementById("viewer");
  document.getElementById("viewerImg").src = src;
  v.style.display = "flex";
}
function closeViewer() {
  document.getElementById("viewer").style.display = "none";
}
function addToCart(id) {
  var p = null;
  for (var i = 0; i < products.length; i++) {
    if (String(products[i].id) === String(id)) {
      p = products[i];
    }
  }
  if (!p) {
    return;
  }
  if (p.sold === "YES" || p.sold === "SOLD") {
    alert("This item is SOLD");
    return;
  }
  cart.push(p);
  updateCartCount();
  showToast("SUCCESSFUL! Added to Cart");
  showCart();
}
function updateCartCount() {
  var el = document.getElementById("cartCount");
  if (el) {
    el.innerText = cart.length;
  }
}
function showCart() {
  var d = document.getElementById("cartDrawer");
  d.style.display = "flex";
  var box = document.getElementById("cartItems");
  var totalBox = document.getElementById("cartTotalBox");
  if (!cart.length) {
    box.innerHTML = "<p>Cart is empty. Tap BUY on any product.</p>";
    totalBox.innerHTML = "";
    return;
  }
  var html = "";
  var total = 0;
  for (var i = 0; i < cart.length; i++) {
    var p = cart[i];
    total += Number(p.price || 0);
    html += '<div style="display:flex;gap:10px;margin-bottom:10px;border:1px solid #FCE7F3;border-radius:12px;padding:8px"><img src="' + fixImg(p.img) + '" style="width:70px;height:70px;object-fit:cover;border-radius:10px;flex-shrink:0"><div style="min-width:0"><b>' + esc(p.cat) + '</b><br><b style="color:#DB2777">₦' + Number(p.price || 0).toLocaleString() + '</b><br><button class="btnLight" type="button" onclick="removeCart(' + i + ')">🗑️ Remove</button></div></div>';
  }
  box.innerHTML = html;
  totalBox.innerHTML = '<div class="card" style="background:#FDF2F8">' +
    '<h3>💰 Total Amount To Pay: ₦' + total.toLocaleString() + '</h3>' +
    '<p style="margin-top:8px"><b>PAY TO:</b><br>ACCT Number: <b>9012238925</b><br>Bank: <b>Opay</b><br>Name: <b>Esther Ocheni, Mary Emmanuel</b></p>' +
    '<p style="font-size:12px;color:#DC2626;margin-top:8px">Note that you pay your delivery fee thank you.</p>' +
    '<p style="font-size:13px;font-weight:900;margin-top:10px">1. Pay first to Opay above<br>2. Upload your Payment Receipt below<br>3. Fill Address + Phone<br>4. Then Submit Order</p>' +
    '<input id="orderAddress" placeholder="🏠 Your Address *">' +
    '<input id="orderPhone" placeholder="📞 Phone Number *">' +
    '<div class="receiptBox"><label style="font-weight:900;font-size:13px">🧾 UPLOAD PAYMENT RECEIPT * - Required</label>' +
    '<input id="orderReceiptFile" type="file" accept="image/*">' +
    '<input id="orderReceiptUrl" placeholder="OR paste Receipt Image URL">' +
    '<div id="receiptPreview"></div>' +
    '<p id="receiptStatus" style="font-size:12px;color:#DC2626">❌ No receipt uploaded yet - Upload receipt before Submit</p></div>' +
    '<button class="btnGold full" type="button" onclick="submitOrder(' + total + ')">✅ SUBMIT ORDER</button></div>';
  var fileInput = document.getElementById("orderReceiptFile");
  if (fileInput) {
    fileInput.addEventListener("change", function() {
      if (fileInput.files && fileInput.files[0]) {
        var reader = new FileReader();
        reader.onload = function(ev) {
          document.getElementById("receiptPreview").innerHTML = '<img src="' + ev.target.result + '" class="receiptPreviewImg"><p style="color:#16A34A;font-weight:900;font-size:12px">✅ Receipt selected - Ready to submit</p>';
          var rs = document.getElementById("receiptStatus");
          rs.innerText = "✅ Receipt selected";
          rs.style.color = "#16A34A";
        };
        reader.readAsDataURL(fileInput.files[0]);
      }
    });
  }
}
function closeCart() {
  document.getElementById("cartDrawer").style.display = "none";
}
function removeCart(i) {
  cart.splice(i, 1);
  updateCartCount();
  showCart();
}
function submitOrder(total) {
  var addr = document.getElementById("orderAddress").value.trim();
  var phone = document.getElementById("orderPhone").value.trim();
  var receiptUrlInput = document.getElementById("orderReceiptUrl").value.trim();
  var fileInput = document.getElementById("orderReceiptFile");
  var file = fileInput ? fileInput.files[0] : null;
  if (!addr || !phone) {
    alert("Fill Address and Phone Number");
    return;
  }
  if (!file && !receiptUrlInput) {
    alert("Please UPLOAD your Payment Receipt first before Submit Order");
    showToast("Upload Payment Receipt First");
    return;
  }
  if (!cart.length) {
    alert("Cart is empty");
    return;
  }
  showToast("Uploading Receipt... Please wait");
  if (file) {
    uploadFile(file, function(url) {
      if (!url && !receiptUrlInput) {
        alert("Receipt upload failed. Try again or paste Receipt URL");
        return;
      }
      finishOrder(total, addr, phone, url || receiptUrlInput);
    });
  } else {
    finishOrder(total, addr, phone, receiptUrlInput);
  }
}
function finishOrder(total, addr, phone, receiptUrl) {
  var tracking = "MC" + Math.floor(100000 + Math.random() * 900000);
  if (isNotConnected()) {
    showToast("SUCCESSFUL! Order Submitted");
    showDynamic('<div class="card"><h2>✅ SUCCESSFUL!</h2><p>Your order has been sent to CEO as SOLD ITEM.</p><p>Payment Receipt:</p><img src="' + receiptUrl + '" style="width:100%;max-height:220px;object-fit:cover;border-radius:12px;border:2px solid #16A34A"><p>Your Tracking ID:</p><h2 style="color:#DB2777">' + tracking + '</h2><button class="btnGold" type="button" onclick="copyTracking(\'' + tracking + '\')">📋 COPY TRACKING ID</button><p style="margin-top:10px">Pay to 9012238925 Opay - Esther Ocheni, Mary Emmanuel<br>Note that you pay your delivery fee thank you.</p></div>');
    cart = [];
    updateCartCount();
    closeCart();
    return;
  }
  var items = cart.map(function(p) { return { id: p.id, cat: p.cat, price: p.price, img: p.img }; });
  apiPost("submitOrder", { email: currentUser.email, address: addr, phone: phone, total: total, tracking: tracking, receipt: receiptUrl, items: JSON.stringify(items) }).then(function() {
    showToast("SUCCESSFUL! Order Submitted");
    showDynamic('<div class="card"><h2>✅ SUCCESSFUL!</h2><p>Your order has been sent to CEO as SOLD ITEM.</p><p>Payment Receipt Uploaded ✅</p><img src="' + fixImg(receiptUrl) + '" style="width:100%;max-height:220px;object-fit:cover;border-radius:12px;border:2px solid #16A34A"><p>Your Tracking ID:</p><h2 style="color:#DB2777">' + tracking + '</h2><button class="btnGold" type="button" onclick="copyTracking(\'' + tracking + '\')">📋 COPY TRACKING ID</button><p style="margin-top:10px">Pay to 9012238925 Opay - Esther Ocheni, Mary Emmanuel<br>Note that you pay your delivery fee thank you.</p></div>');
    cart = [];
    updateCartCount();
    closeCart();
  });
}
function copyTracking(id) {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(id).then(function() {
      showToast("SUCCESSFUL! Tracking ID Copied");
    });
  } else {
    alert("Tracking ID: " + id);
  }
}
function renderTrack() {
  var box = document.getElementById("mainContent");
  box.innerHTML = '<div class="card"><h3>📦 TRACK ORDER</h3><input id="trackId" placeholder="Enter Tracking ID e.g MC123456 *"><button class="btnGold full" type="button" onclick="doTrack()">📦 TRACK</button><div id="trackBox"></div></div>';
}
function doTrack() {
  var id = document.getElementById("trackId").value.trim().toUpperCase();
  if (!id) {
    alert("Enter Tracking ID");
    return;
  }
  if (isNotConnected()) {
    document.getElementById("trackBox").innerHTML = '<p>Demo - Tracking ' + esc(id) + '</p><div class="trackSteps"><button class="green" type="button">✅ ORDER PAID</button><button type="button">⏳ 7DAYS TO DELIVERED</button><button type="button">🚚 ORDER ON WAY</button><button type="button">📦 DELIVERED</button></div>';
    return;
  }
  api("getOrderByTracking", "tracking=" + encodeURIComponent(id)).then(function(j) {
    var o = j.data || null;
    if (!o) {
      document.getElementById("trackBox").innerHTML = "<p>Tracking ID not found.</p>";
      return;
    }
    var status = o.status || "ORDER PAID";
    var steps = ["ORDER PAID", "3DAYS TO DELIVERED", "ORDER ON WAY", "DELIVERED"];
    var idx = steps.indexOf(status);
    var h = '<div class="card"><p><b>Tracking:</b> ' + esc(o.tracking) + '</p><p><b>Total:</b> ₦' + Number(o.total || 0).toLocaleString() + '</p><p><b>Address:</b> ' + esc(o.address) + '</p><div class="trackSteps">';
    for (var i = 0; i < steps.length; i++) {
      var cls = (i <= idx) ? "green" : "";
      h += '<button class="' + cls + '" type="button">' + (i <= idx ? "✅ " : "") + steps[i] + '</button>';
    }
    h += '</div></div>';
    document.getElementById("trackBox").innerHTML = h;
  });
}
function ceoStep2() {
  var name = document.getElementById("ceoName").value.trim();
  if (!name) {
    alert("Enter your NAME");
    return;
  }
  currentCEO = { name: name };
  document.getElementById("ceoStep1").style.display = "none";
  document.getElementById("ceoStep2").style.display = "block";
  document.getElementById("ceoNameShow").innerText = "Welcome " + name + " - Enter Verify Code and Password";
}
function ceoLogin() {
  var code = document.getElementById("ceoCode").value.trim();
  var pass = document.getElementById("ceoPass").value.trim();
  if (!code || !pass) {
    alert("Enter Verify Code and Password");
    return;
  }
  if (code !== "30507555") {
    alert("Wrong Verify Code");
    return;
  }
  if (pass !== "admin123") {
    if (isNotConnected()) {
      alert("Wrong Password - Default admin123");
      return;
    }
    apiPost("ceoLogin", { pass: pass }).then(function(j) {
      if (!j || !j.valid) {
        alert("Wrong Password");
        return;
      }
      showCEODash();
    });
    return;
  }
  showCEODash();
}
function showCEODash() {
  showToast("SUCCESSFUL! Welcome CEO " + currentCEO.name);
  document.getElementById("ceoDash").innerHTML = '<div class="card"><h3>👋 Welcome CEO, ' + esc(currentCEO.name) + '</h3><div class="grid3"><button class="btnGold" type="button" onclick="ceoAdvert()">📢 ADVERT PLACEMENT</button><button class="btnDark" type="button" onclick="ceoCollection()">👗 COLLECTION</button><button class="btnGold" type="button" onclick="ceoSold()">🛒 SOLD ITEMs</button><button class="btnDark" type="button" onclick="ceoTrack()">📦 TRACK ORDER</button><button class="btnLight" type="button" onclick="ceoReset()">🔑 RESET PASSWORD</button></div></div><button class="btnLight full" type="button" onclick="logout()" style="background:#FEE2E2;color:#DC2626;font-weight:900">🚪 LOGOUT</button>';
}
function ceoAdvert() {
  showDynamic('<div class="card"><h3>📢 ADVERT PLACEMENT - CEO</h3><label>Upload Image png / jpg</label><input id="adFile" type="file" accept="image/*"><input id="adImgUrl" placeholder="OR paste Image URL"><input id="adTitle" placeholder="✍️ Short Title *"><input id="adUrl" placeholder="🔗 URL (if any)"><button class="btnGold full" type="button" onclick="saveAdvert()">💾 SAVE - Show at Home</button></div><div id="advertList"></div>');
  if (isNotConnected()) {
    document.getElementById("advertList").innerHTML = "<p>Connect Google Sheet to see adverts list.</p>";
    return;
  }
  api("getAdverts").then(function(j) {
    var list = j.data || [];
    var h = '<div class="card"><h3>📋 Adverts List</h3><table><tr><th>IMAGE</th><th>TITLE</th><th>ACTION</th></tr>';
    for (var i = 0; i < list.length; i++) {
      h += '<tr><td><img src="' + fixImg(list[i].img) + '" style="width:60px;height:60px;object-fit:cover;border-radius:8px"></td><td>' + esc(list[i].title) + '</td><td><button class="btnLight" type="button" onclick="deleteAdvert(\'' + list[i].id + '\')">🗑️ DELETE</button></td></tr>';
    }
    h += '</table>' + (!list.length ? "<p>No adverts yet</p>" : "") + '</div>';
    document.getElementById("advertList").innerHTML = h;
  });
}
function saveAdvert() {
  var title = document.getElementById("adTitle").value.trim();
  var url = document.getElementById("adUrl").value.trim();
  var imgUrl = document.getElementById("adImgUrl").value.trim();
  if (!title) {
    alert("Enter Short Title");
    return;
  }
  if (isNotConnected()) {
    showToast("SUCCESSFUL! Advert Saved");
    alert("SUCCESSFUL! Advert Saved - Will show at Home");
    return;
  }
  var file = document.getElementById("adFile").files[0];
  if (file) {
    uploadFile(file, function(u) {
      finishAdvert(title, url, u || imgUrl);
    });
  } else {
    finishAdvert(title, url, imgUrl);
  }
}
function finishAdvert(title, url, img) {
  if (!img) {
    alert("Upload Image or Paste URL");
    return;
  }
  apiPost("saveAdvert", { title: title, url: url, img: img }).then(function() {
    showToast("SUCCESSFUL! Advert Saved");
    alert("SUCCESSFUL! Advert Saved - Now showing at Home");
    ceoAdvert();
  });
}
function deleteAdvert(id) {
  if (!confirm("Delete this advert from Home too?")) {
    return;
  }
  apiPost("deleteAdvert", { id: id }).then(function() {
    showToast("SUCCESSFUL! Advert Deleted");
    alert("SUCCESSFUL! Advert Deleted");
    ceoAdvert();
  });
}
function ceoCollection() {
  showDynamic('<div class="card"><h3>👗 COLLECTION - CEO Upload</h3><label>Upload Image png / jpg</label><input id="colFile" type="file" accept="image/*"><input id="colImgUrl" placeholder="OR paste Image URL"><label>Category</label><select id="colCat"><option>Bags</option><option>Shoes</option><option>Dress</option><option>Suit</option><option>Hairs</option><option>T-shirt</option><option>Long sleeve shirt</option><option>Ankara wrapper</option></select><input id="colPrice" type="number" placeholder="💰 Price Tag *"><button class="btnGold full" type="button" onclick="saveProduct()">💾 SAVE - Show at Executive Collection + Home Latest 5</button></div><div id="productList"></div>');
  if (isNotConnected()) {
    document.getElementById("productList").innerHTML = "<p>Connect Google Sheet to see products list.</p>";
    return;
  }
  api("getProducts").then(function(j) {
    var list = j.data || [];
    var h = '<div class="card"><h3>📋 Products List</h3><table><tr><th>IMAGE</th><th>CATEGORY</th><th>PRICE</th><th>SOLD?</th><th>ACTION</th></tr>';
    for (var i = 0; i < list.length; i++) {
      h += '<tr><td><img src="' + fixImg(list[i].img) + '" style="width:60px;height:60px;object-fit:cover;border-radius:8px"></td><td>' + esc(list[i].cat) + '</td><td>₦' + Number(list[i].price || 0).toLocaleString() + '</td><td>' + esc(list[i].sold) + '</td><td><button class="btnLight" type="button" onclick="deleteProduct(\'' + list[i].id + '\')">🗑️ DELETE</button></td></tr>';
    }
    h += '</table>' + (!list.length ? "<p>No products yet</p>" : "") + '</div>';
    document.getElementById("productList").innerHTML = h;
  });
}
function saveProduct() {
  var cat = document.getElementById("colCat").value;
  var price = document.getElementById("colPrice").value;
  var imgUrl = document.getElementById("colImgUrl").value.trim();
  if (!price) {
    alert("Enter Price Tag");
    return;
  }
  if (isNotConnected()) {
    showToast("SUCCESSFUL! Product Saved");
    alert("SUCCESSFUL! Product Saved");
    return;
  }
  var file = document.getElementById("colFile").files[0];
  if (file) {
    uploadFile(file, function(u) {
      finishProduct(cat, price, u || imgUrl);
    });
  } else {
    finishProduct(cat, price, imgUrl);
  }
}
function finishProduct(cat, price, img) {
  if (!img) {
    alert("Upload Image or Paste URL");
    return;
  }
  apiPost("saveProduct", { cat: cat, price: price, img: img }).then(function() {
    showToast("SUCCESSFUL! Product Saved");
    alert("SUCCESSFUL! Product Saved - Now at Executive Collection + Home Latest 5");
    ceoCollection();
  });
}
function deleteProduct(id) {
  if (!confirm("Delete this product from Executive Collection and Home?")) {
    return;
  }
  apiPost("deleteProduct", { id: id }).then(function() {
    showToast("SUCCESSFUL! Product Deleted");
    alert("SUCCESSFUL! Product Deleted");
    ceoCollection();
  });
}
function ceoSold() {
  if (isNotConnected()) {
    showDynamic('<div class="card"><h3>🛒 SOLD ITEMs - CEO (Demo)</h3><p>Connect Google Sheet to see real orders.</p></div>');
    return;
  }
  api("getOrders").then(function(j) {
    var list = j.data || [];
    var h = '<div class="card"><h3>🛒 SOLD ITEMs</h3><table><tr><th>IMAGE</th><th>PRICE</th><th>ADDRESS</th><th>PHONE</th><th>🧾 RECEIPT</th><th>TRACKING ID</th><th>STATUS</th><th>ACTION</th></tr>';
    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      var items = [];
      try {
        items = JSON.parse(o.items || "[]");
      } catch (e) {}
      var imgHtml = "";
      for (var k = 0; k < items.length; k++) {
        imgHtml += '<img src="' + fixImg(items[k].img) + '" style="width:50px;height:50px;object-fit:cover;border-radius:8px;margin:2px">';
      }
      var receiptHtml = o.receipt ? '<a href="' + fixImg(o.receipt) + '" target="_blank"><img src="' + fixImg(o.receipt) + '" style="width:60px;height:60px;object-fit:cover;border-radius:8px;border:2px solid #16A34A"><br>View Receipt</a>' : 'No Receipt';
      h += '<tr><td>' + imgHtml + '</td><td>₦' + Number(o.total || 0).toLocaleString() + '</td><td>' + esc(o.address) + '</td><td>' + esc(o.phone) + '</td><td>' + receiptHtml + '</td><td><b>' + esc(o.tracking) + '</b></td><td>' + esc(o.status) + '</td><td><button class="btnGreen" type="button" onclick="markPaid(\'' + o.tracking + '\')">✅ PAID</button> <button class="btnLight" type="button" onclick="deleteOrder(\'' + o.tracking + '\')">🗑️ DELETED</button></td></tr>';
    }
    h += '</table>' + (!list.length ? "<p>No sold items yet</p>" : "") + '</div>';
    showDynamic(h);
  });
}
function markPaid(tracking) {
  apiPost("markPaid", { tracking: tracking }).then(function() {
    showToast("SUCCESSFUL! Marked PAID - Item now shows SOLD");
    alert("SUCCESSFUL! Marked PAID - Item now shows SOLD on image");
    ceoSold();
  });
}
function deleteOrder(tracking) {
  if (!confirm("Delete this sold item?")) {
    return;
  }
  apiPost("deleteOrder", { tracking: tracking }).then(function() {
    showToast("SUCCESSFUL! Deleted");
    alert("SUCCESSFUL! Deleted");
    ceoSold();
  });
}
function ceoTrack() {
  showDynamic('<div class="card"><h3>📦 TRACK ORDER - CEO</h3><input id="ceoTrackId" placeholder="Enter Tracking ID *"><button class="btnGold full" type="button" onclick="doCeoTrack()">📦 TRACK</button><div id="ceoTrackBox"></div></div>');
}
function doCeoTrack() {
  var id = document.getElementById("ceoTrackId").value.trim().toUpperCase();
  if (!id) {
    alert("Enter Tracking ID");
    return;
  }
  if (isNotConnected()) {
    document.getElementById("ceoTrackBox").innerHTML = '<p>Demo Tracking ' + esc(id) + '</p><div class="trackSteps"><button class="green" type="button" onclick="alert(\'SUCCESSFUL!\')">✅ ORDER PAID</button><button type="button">⏳ 3DAYS TO DELIVERED</button><button type="button">🚚 ORDER ON WAY</button><button type="button">📦 DELIVERED</button></div>';
    return;
  }
  api("getOrderByTracking", "tracking=" + encodeURIComponent(id)).then(function(j) {
    var o = j.data || null;
    if (!o) {
      document.getElementById("ceoTrackBox").innerHTML = "<p>Tracking ID not found.</p>";
      return;
    }
    var steps = ["ORDER PAID", "3DAYS TO DELIVERED", "ORDER ON WAY", "DELIVERED"];
    var idx = steps.indexOf(o.status);
    var h = '<p><b>Tracking:</b> ' + esc(o.tracking) + ' • <b>Total:</b> ₦' + Number(o.total || 0).toLocaleString() + '</p><div class="trackSteps">';
    for (var i = 0; i < steps.length; i++) {
      var cls = (i <= idx) ? "green" : "";
      h += '<button class="' + cls + '" type="button" onclick="ceoSetStatus(\'' + o.tracking + '\',\'' + steps[i] + '\')">' + (i <= idx ? "✅ " : "") + steps[i] + '</button>';
    }
    h += '</div><p style="font-size:12px;color:#64748B;margin-top:8px">Tap any status to turn it green and update customer TRACK ORDER.</p>';
    document.getElementById("ceoTrackBox").innerHTML = h;
  });
}
function ceoSetStatus(tracking, status) {
  apiPost("updateOrderStatus", { tracking: tracking, status: status }).then(function() {
    showToast("SUCCESSFUL! Status Updated to " + status);
    alert("SUCCESSFUL! Status Updated to " + status);
    document.getElementById("ceoTrackId").value = tracking;
    doCeoTrack();
  });
}
function ceoReset() {
  showDynamic('<div class="card"><h3>🔑 RESET PASSWORD - CEO PORTAL</h3><input id="ceoOld" type="password" placeholder="🔑 OLD PASSWORD"><input id="ceoNew" type="password" placeholder="🔑 NEW PASSWORD"><button class="btnGold full" type="button" onclick="doCeoReset()">💾 SAVE</button></div>');
}
function doCeoReset() {
  var o = document.getElementById("ceoOld").value;
  var n = document.getElementById("ceoNew").value;
  if (!o || !n) {
    alert("Fill both");
    return;
  }
  if (isNotConnected()) {
    showToast("SUCCESSFUL! Password Changed");
    alert("SUCCESSFUL! Password Changed");
    return;
  }
  apiPost("ceoResetPass", { old: o, newPass: n }).then(function(j) {
    if (j.status === "ok") {
      showToast("SUCCESSFUL! Password Changed");
      alert("SUCCESSFUL! Password Changed");
    } else {
      alert("Wrong Old Password");
    }
  });
}