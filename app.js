// ===== 1. Supabase 연결 =====
const SUPABASE_URL = "https://dyiuekfqpmwotljpmgip.supabase.co";
const SUPABASE_KEY = "sb_publishable_elanuMi2M1KLpKC1vjmX0A_h2gHTpRv";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// ===== 2. 화면 요소 가져오기 =====
// 로그인 화면
const authSection = document.getElementById("auth-section");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const nicknameInput = document.getElementById("nickname");
const message = document.getElementById("message");

// 로그인 후 화면
const marketSection = document.getElementById("market-section");
const userInfo = document.getElementById("user-info");
const logoutBtn = document.getElementById("logout-btn");
const searchInput = document.getElementById("search-input");
const categoryBar = document.getElementById("category-bar");
const listTitle = document.getElementById("list-title");
const productList = document.getElementById("product-list");
const navHome = document.getElementById("nav-home");
const navSell = document.getElementById("nav-sell");
const navMine = document.getElementById("nav-mine");

// 판매하기 창
const productImage = document.getElementById("product-image");
const imagePreview = document.getElementById("image-preview");
const productName = document.getElementById("product-name");
const productCategory = document.getElementById("product-category");
const productCondition = document.getElementById("product-condition");
const productPrice = document.getElementById("product-price");
const productFree = document.getElementById("product-free");
const productPlace = document.getElementById("product-place");
const productDesc = document.getElementById("product-desc");
const addProductBtn = document.getElementById("add-product-btn");
const productMessage = document.getElementById("product-message");

// 상품 정보 창
const detailContent = document.getElementById("detail-content");

// ===== 3. 지금 상태를 기억하는 변수 =====
let currentUserId = null;     // 로그인한 학생의 ID
let allProducts = [];         // DB에서 불러온 전체 상품
let selectedCategory = "";    // 고른 카테고리 ("" = 전체)
let searchText = "";          // 검색어
let showMineOnly = false;     // '내 상품'만 보기

function showMessage(text) {
  message.textContent = text;
}

// ===== 4. 회원가입 / 로그인 / 로그아웃 =====
async function signUp() {
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  const nickname = nicknameInput.value.trim();

  if (!email || !password || !nickname) {
    showMessage("이메일, 비밀번호, 닉네임을 모두 입력해 주세요.");
    return;
  }
    if (!email.toLowerCase().endsWith("@kijun.hs.kr")) {
    showMessage("기전여고 학교 메일(@kijun.hs.kr)로만 가입할 수 있습니다.");
    return;
  }

  const { data, error } = await supabaseClient.auth.signUp({
    email,
    password,
    options: { data: { nickname } }
  });

  if (error) {
    showMessage("회원가입 실패: " + error.message);
  } else if (data.session) {
    showMessage("회원가입 완료!");
  } else {
    showMessage("가입 확인 메일을 보냈습니다. 메일의 링크를 눌러 주세요.");
  }
}

async function logIn() {
  const { error } = await supabaseClient.auth.signInWithPassword({
    email: emailInput.value.trim(),
    password: passwordInput.value
  });
  if (error) showMessage("로그인 실패: " + error.message);
}

async function logOut() {
  await supabaseClient.auth.signOut();
}

// 학교 구글 계정으로 로그인
async function logInWithGoogle() {
  const { error } = await supabaseClient.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: window.location.origin + window.location.pathname,
      queryParams: {
        hd: "kijun.hs.kr",
        prompt: "select_account"
      }
    }
  });
  if (error) showMessage("구글 로그인 실패: " + error.message);
}

// 로그인이 거절되고 돌아왔을 때 안내하기
const loginError = new URLSearchParams(
  window.location.hash.substring(1) || window.location.search
).get("error_description");
if (loginError) {
  showMessage("로그인 실패: 학교 구글 계정(@kijun.hs.kr)인지 확인해 주세요.");
  history.replaceState(null, "", window.location.pathname);
}

// ===== 5. 로그인 상태에 따라 화면 바꾸기 =====
async function updateScreen(session) {
  if (session) {
    currentUserId = session.user.id;
    const { data: profile } = await supabaseClient
      .from("profiles")
      .select("nickname")
      .eq("id", session.user.id)
      .single();

    userInfo.textContent = (profile ? profile.nickname : session.user.email) + "님";
    authSection.hidden = true;
    marketSection.hidden = false;
    loadProducts();
  } else {
    currentUserId = null;
    userInfo.textContent = "";
    authSection.hidden = false;
    marketSection.hidden = true;
    closeModal("sell-modal");
    closeModal("detail-modal");
    showMessage("");
  }
}

supabaseClient.auth.onAuthStateChange((event, session) => {
  setTimeout(() => updateScreen(session), 0);
});

// ===== 6. 팝업 창 열고 닫기 =====
function openModal(id) {
  document.getElementById(id).hidden = false;
  document.body.classList.add("no-scroll");
}

function closeModal(id) {
  document.getElementById(id).hidden = true;
  document.body.classList.remove("no-scroll");
}

// ✕ 버튼을 누르면 닫기
document.querySelectorAll(".close-btn").forEach(btn => {
  btn.addEventListener("click", () => closeModal(btn.dataset.close));
});

// 창 바깥의 어두운 부분을 누르면 닫기
document.querySelectorAll(".modal").forEach(modal => {
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal(modal.id);
  });
});

// ===== 7. 사진 처리 =====
// 사진 크기 줄이기 (가로·세로 최대 1200px, JPG로 변환)
function resizeImage(file, maxSize = 1200) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let width = img.width;
      let height = img.height;
      if (width > maxSize || height > maxSize) {
        const ratio = Math.min(maxSize / width, maxSize / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      canvas.getContext("2d").drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(img.src);
      canvas.toBlob(
        blob => blob ? resolve(blob) : reject(new Error("사진 변환에 실패했습니다.")),
        "image/jpeg",
        0.8
      );
    };
    img.onerror = () => reject(new Error("이 사진 형식은 읽을 수 없습니다. JPG나 PNG로 올려 주세요."));
    img.src = URL.createObjectURL(file);
  });
}

// 사진을 Storage에 올리고 주소 돌려받기
async function uploadImage(file) {
  const { data: { session } } = await supabaseClient.auth.getSession();
  const blob = await resizeImage(file);
  const path = `${session.user.id}/${crypto.randomUUID()}.jpg`;   // 한글 파일명 문제 없음

  const { error } = await supabaseClient.storage
    .from("product-images")
    .upload(path, blob, { contentType: "image/jpeg" });
  if (error) throw error;

  const { data } = supabaseClient.storage.from("product-images").getPublicUrl(path);
  return data.publicUrl;
}

// 사진을 고르면 미리보기 보여 주기
productImage.addEventListener("change", () => {
  const file = productImage.files[0];
  if (file) {
    imagePreview.src = URL.createObjectURL(file);
    imagePreview.hidden = false;
  } else {
    imagePreview.hidden = true;
    imagePreview.removeAttribute("src");
  }
});

// ===== 8. 상품 등록 =====
function resetSellForm() {
  productImage.value = "";
  imagePreview.hidden = true;
  imagePreview.removeAttribute("src");
  productName.value = "";
  productCategory.value = "";
  productCondition.value = "";
  productPrice.value = "";
  productPrice.disabled = false;
  productFree.checked = false;
  productPlace.value = "";
  productDesc.value = "";
  productMessage.textContent = "";
}

async function addProduct() {
  const name = productName.value.trim();
  const isFree = productFree.checked;
  const price = isFree ? 0 : Number(productPrice.value);
  const file = productImage.files[0];

  if (!name) {
    productMessage.textContent = "상품 이름을 입력해 주세요.";
    return;
  }
  if (!isFree && (productPrice.value === "" || price < 0)) {
    productMessage.textContent = "가격을 입력하거나 '무료 나눔'을 체크해 주세요.";
    return;
  }

  addProductBtn.disabled = true;
  productMessage.textContent = file ? "사진 올리는 중..." : "등록 중...";

  try {
    let imageUrl = null;
    if (file) {
      imageUrl = await uploadImage(file);
    }

    const { error } = await supabaseClient.from("products").insert({
      name: name,
      category: productCategory.value,
      condition: productCondition.value,
      price: price,
      is_free: isFree,
      place: productPlace.value.trim(),
      description: productDesc.value.trim(),
      image_url: imageUrl
      // user_id는 DB가 자동으로 채움
    });
    if (error) throw error;

    resetSellForm();
    closeModal("sell-modal");
    goHome();
    loadProducts();
  } catch (err) {
    productMessage.textContent = "등록 실패: " + err.message;
  } finally {
    addProductBtn.disabled = false;
  }
}

productFree.addEventListener("change", () => {
  productPrice.disabled = productFree.checked;
  if (productFree.checked) productPrice.value = "";
});

// ===== 9. 상품 목록 불러오기와 거르기 =====
async function loadProducts() {
  const { data, error } = await supabaseClient
    .from("products")
    .select("*, profiles(nickname)")
    .order("created_at", { ascending: false });

  if (error) {
    productList.textContent = "상품을 불러오지 못했습니다: " + error.message;
    return;
  }
  allProducts = data;
  applyFilters();
}

// 카테고리, 검색어, '내 상품' 조건에 맞는 상품만 골라 보여 주기
function applyFilters() {
  let list = allProducts;

  if (showMineOnly) {
    list = list.filter(p => p.user_id === currentUserId);
  }
  if (selectedCategory) {
    list = list.filter(p => p.category === selectedCategory);
  }
  if (searchText) {
    const keyword = searchText.toLowerCase();
    list = list.filter(p =>
      (p.name || "").toLowerCase().includes(keyword) ||
      (p.description || "").toLowerCase().includes(keyword)
    );
  }

  if (showMineOnly) {
    listTitle.textContent = "내가 올린 상품";
  } else {
    listTitle.textContent = selectedCategory || "최근 등록된 상품";
  }

  renderProducts(list);
}

// ===== 10. 화면에 그리기 =====
// 학생이 입력한 글자를 안전하게 보여 주기 위한 장치
function safeText(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

function priceText(p) {
  return p.is_free ? "무료 나눔" : Number(p.price).toLocaleString() + "원";
}

// "3분 전", "2일 전"처럼 보여 주기
function timeAgo(dateString) {
  const seconds = (Date.now() - new Date(dateString).getTime()) / 1000;
  if (seconds < 60) return "방금 전";
  if (seconds < 3600) return Math.floor(seconds / 60) + "분 전";
  if (seconds < 86400) return Math.floor(seconds / 3600) + "시간 전";
  if (seconds < 86400 * 7) return Math.floor(seconds / 86400) + "일 전";
  return new Date(dateString).toLocaleDateString("ko-KR");
}

// 상품 목록 (바둑판 배열)
function renderProducts(products) {
  if (products.length === 0) {
    const text = showMineOnly ? "아직 올린 상품이 없습니다." : "조건에 맞는 상품이 없습니다.";
    productList.innerHTML = `<p class="empty">${text}</p>`;
    return;
  }

  productList.innerHTML = products.map(p => `
    <div class="product-card" data-id="${p.id}">
      <div class="thumb">
        ${p.image_url
          ? `<img src="${safeText(p.image_url)}" alt="${safeText(p.name)}" loading="lazy">`
          : `<div class="no-img">사진 없음</div>`}
        ${p.status !== "판매중" ? `<span class="status-badge">${safeText(p.status)}</span>` : ""}
      </div>
      <p class="card-name">${safeText(p.name)}</p>
      <p class="card-price ${p.is_free ? "free" : ""}">${priceText(p)}</p>
      <p class="card-meta">${p.place ? safeText(p.place) + " · " : ""}${timeAgo(p.created_at)}</p>
    </div>
  `).join("");
}

// 상품 정보 창
function openDetail(id) {
  const p = allProducts.find(item => item.id === id);
  if (!p) return;

  const isMine = p.user_id === currentUserId;
  const nickname = p.profiles ? p.profiles.nickname : "알 수 없음";

  detailContent.innerHTML = `
    ${p.image_url
      ? `<img class="detail-img" src="${safeText(p.image_url)}" alt="${safeText(p.name)}">`
      : `<div class="detail-img no-img">사진 없음</div>`}

    <div class="seller">
      <div class="avatar">${safeText(nickname.charAt(0))}</div>
      <div>
        <p class="seller-name">${safeText(nickname)}</p>
        <p class="seller-sub">${p.place ? "거래 장소: " + safeText(p.place) : "거래 장소 미정"}</p>
      </div>
    </div>

    <div class="tags">
      <span class="tag status">${safeText(p.status)}</span>
      ${p.category ? `<span class="tag">${safeText(p.category)}</span>` : ""}
      ${p.condition ? `<span class="tag">${safeText(p.condition)}</span>` : ""}
    </div>
    <h3 class="detail-name">${safeText(p.name)}</h3>
    <p class="detail-price">${priceText(p)}</p>
    <p class="detail-time">${timeAgo(p.created_at)}</p>
    <p class="detail-desc">${safeText(p.description) || "설명이 없습니다."}</p>

    ${isMine ? `
      <div class="my-controls">
        <select class="status-select" data-id="${p.id}">
          <option ${p.status === "판매중" ? "selected" : ""}>판매중</option>
          <option ${p.status === "예약중" ? "selected" : ""}>예약중</option>
          <option ${p.status === "거래완료" ? "selected" : ""}>거래완료</option>
        </select>
        <button class="delete-btn" data-id="${p.id}">삭제</button>
      </div>
    ` : `
      <p class="contact-note">채팅 기능은 준비 중이에요. 판매자를 학교에서 직접 만나 거래해 주세요.</p>
    `}
  `;
  openModal("detail-modal");
}

// ===== 11. 내 상품 관리 =====
async function changeStatus(id, newStatus) {
  const { error } = await supabaseClient
    .from("products")
    .update({ status: newStatus })
    .eq("id", id);

  if (error) alert("상태 변경 실패: " + error.message);
  await loadProducts();
  openDetail(id);    // 바뀐 내용으로 정보 창 다시 그리기
}

async function deleteProduct(id) {
  if (!confirm("이 상품을 삭제할까요? 삭제하면 되돌릴 수 없습니다.")) return;

  const product = allProducts.find(p => p.id === id);

  const { error } = await supabaseClient
    .from("products")
    .delete()
    .eq("id", id);

  if (error) {
    alert("삭제 실패: " + error.message);
    return;
  }

  // 사진이 있으면 Storage에서도 지우기
  if (product && product.image_url) {
    const path = product.image_url.split("/product-images/")[1];
    if (path) {
      await supabaseClient.storage.from("product-images").remove([path]);
    }
  }

  closeModal("detail-modal");
  loadProducts();
}

// ===== 12. 메뉴와 버튼 연결 =====
function setActiveNav(button) {
  navHome.classList.remove("active");
  navMine.classList.remove("active");
  button.classList.add("active");
}

function goHome() {
  showMineOnly = false;
  setActiveNav(navHome);
  applyFilters();
}

navHome.addEventListener("click", () => {
  goHome();
  window.scrollTo(0, 0);
});

navMine.addEventListener("click", () => {
  showMineOnly = true;
  setActiveNav(navMine);
  applyFilters();
  window.scrollTo(0, 0);
});

navSell.addEventListener("click", () => {
  resetSellForm();
  openModal("sell-modal");
});

// 카테고리 버튼
categoryBar.addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  categoryBar.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
  chip.classList.add("active");
  selectedCategory = chip.dataset.category;
  applyFilters();
});

// 검색창 (글자를 칠 때마다 바로 거르기)
searchInput.addEventListener("input", () => {
  searchText = searchInput.value.trim();
  applyFilters();
});

// 상품 카드를 누르면 정보 창 열기
productList.addEventListener("click", (e) => {
  const card = e.target.closest(".product-card");
  if (card) openDetail(Number(card.dataset.id));
});

// 정보 창 안의 상태 변경, 삭제
detailContent.addEventListener("change", (e) => {
  if (e.target.classList.contains("status-select")) {
    changeStatus(Number(e.target.dataset.id), e.target.value);
  }
});

detailContent.addEventListener("click", (e) => {
  if (e.target.classList.contains("delete-btn")) {
    deleteProduct(Number(e.target.dataset.id));
  }
});

document.getElementById("signup-btn").addEventListener("click", signUp);
document.getElementById("login-btn").addEventListener("click", logIn);
logoutBtn.addEventListener("click", logOut);
addProductBtn.addEventListener("click", addProduct);
document.getElementById("google-btn").addEventListener("click", logInWithGoogle);