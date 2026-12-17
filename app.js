// ===== 1. Supabase 연결 =====
const SUPABASE_URL = "https://dyiuekfqpmwotljpmgip.supabase.co";
const SUPABASE_KEY = "sb_publishable_elanuMi2M1KLpKC1vjmX0A_h2gHTpRv";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// ===== 2. 화면 요소 가져오기 =====
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const nicknameInput = document.getElementById("nickname");
const message = document.getElementById("message");
const userInfo = document.getElementById("user-info");
const logoutBtn = document.getElementById("logout-btn");
const authSection = document.getElementById("auth-section");
const marketSection = document.getElementById("market-section");

const productName = document.getElementById("product-name");
const productCategory = document.getElementById("product-category");
const productCondition = document.getElementById("product-condition");
const productPrice = document.getElementById("product-price");
const productFree = document.getElementById("product-free");
const productPlace = document.getElementById("product-place");
const productImage = document.getElementById("product-image");
const productDesc = document.getElementById("product-desc");
const productMessage = document.getElementById("product-message");
const productList = document.getElementById("product-list");
const addProductBtn = document.getElementById("add-product-btn");

let currentUserId = null;     // 지금 로그인한 학생의 ID
let currentProducts = [];     // 화면에 보이는 상품 목록

function showMessage(text) {
  message.textContent = text;
}

// ===== 3. 회원가입 / 로그인 / 로그아웃 =====
async function signUp() {
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  const nickname = nicknameInput.value.trim();

  if (!email || !password || !nickname) {
    showMessage("이메일, 비밀번호, 닉네임을 모두 입력해 주세요.");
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

// ===== 4. 로그인 상태에 따라 화면 바꾸기 =====
async function updateScreen(session) {
  if (session) {
    currentUserId = session.user.id;
    const { data: profile } = await supabaseClient
      .from("profiles")
      .select("nickname")
      .eq("id", session.user.id)
      .single();

    userInfo.textContent = (profile ? profile.nickname : session.user.email) + "님";
    logoutBtn.hidden = false;
    authSection.hidden = true;
    marketSection.hidden = false;
    loadProducts();
  } else {
    currentUserId = null;
    userInfo.textContent = "";
    logoutBtn.hidden = true;
    authSection.hidden = false;
    marketSection.hidden = true;
    showMessage("");
  }
}

supabaseClient.auth.onAuthStateChange((event, session) => {
  setTimeout(() => updateScreen(session), 0);
});

// ===== 5. 사진 처리 =====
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

async function uploadImage(file) {
  const { data: { session } } = await supabaseClient.auth.getSession();
  const blob = await resizeImage(file);
  const path = `${session.user.id}/${crypto.randomUUID()}.jpg`;

  const { error } = await supabaseClient.storage
    .from("product-images")
    .upload(path, blob, { contentType: "image/jpeg" });
  if (error) throw error;

  const { data } = supabaseClient.storage.from("product-images").getPublicUrl(path);
  return data.publicUrl;
}

// ===== 6. 상품 등록 =====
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
    });
    if (error) throw error;

    productName.value = "";
    productCategory.value = "";
    productCondition.value = "";
    productPrice.value = "";
    productFree.checked = false;
    productPrice.disabled = false;
    productPlace.value = "";
    productImage.value = "";
    productDesc.value = "";

    productMessage.textContent = "등록되었습니다!";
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

// ===== 7. 상품 목록 불러오기 =====
async function loadProducts() {
  const { data, error } = await supabaseClient
    .from("products")
    .select("*, profiles(nickname)")
    .order("created_at", { ascending: false });

  if (error) {
    productList.textContent = "상품을 불러오지 못했습니다: " + error.message;
    return;
  }
  renderProducts(data);
}

function safeText(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

function renderProducts(products) {
  currentProducts = products;

  if (products.length === 0) {
    productList.innerHTML = '<p class="empty">아직 등록된 상품이 없습니다.</p>';
    return;
  }

  productList.innerHTML = products.map(p => {
    const isMine = p.user_id === currentUserId;

    return `
    <div class="product-card ${p.status === "거래완료" ? "sold" : ""}">
      ${p.image_url
        ? `<img class="product-img" src="${safeText(p.image_url)}" alt="${safeText(p.name)}">`
        : `<div class="product-img no-img">사진 없음</div>`}
      <div class="tags">
        <span class="tag status">${safeText(p.status)}</span>
        ${p.category ? `<span class="tag">${safeText(p.category)}</span>` : ""}
        ${p.condition ? `<span class="tag">${safeText(p.condition)}</span>` : ""}
        ${isMine ? `<span class="tag mine">내 상품</span>` : ""}
      </div>
      <h3>${safeText(p.name)}</h3>
      <p class="price">${p.is_free ? "무료 나눔" : Number(p.price).toLocaleString() + "원"}</p>
      <p class="desc">${safeText(p.description)}</p>
      <p class="meta">
        ${safeText(p.profiles ? p.profiles.nickname : "알 수 없음")}
        ${p.place ? " · " + safeText(p.place) : ""}
        · ${new Date(p.created_at).toLocaleDateString("ko-KR")}
      </p>

      ${isMine ? `
        <div class="my-controls">
          <select class="status-select" data-id="${p.id}">
            <option ${p.status === "판매중" ? "selected" : ""}>판매중</option>
            <option ${p.status === "예약중" ? "selected" : ""}>예약중</option>
            <option ${p.status === "거래완료" ? "selected" : ""}>거래완료</option>
          </select>
          <button class="delete-btn" data-id="${p.id}">삭제</button>
        </div>
      ` : ""}
    </div>`;
  }).join("");
}

// ===== 8. 내 상품 관리 =====
async function changeStatus(id, newStatus) {
  const { error } = await supabaseClient
    .from("products")
    .update({ status: newStatus })
    .eq("id", id);

  if (error) alert("상태 변경 실패: " + error.message);
  loadProducts();
}

async function deleteProduct(id) {
  if (!confirm("이 상품을 삭제할까요? 삭제하면 되돌릴 수 없습니다.")) return;

  const product = currentProducts.find(p => p.id === id);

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

  loadProducts();
}

productList.addEventListener("change", (e) => {
  if (e.target.classList.contains("status-select")) {
    changeStatus(Number(e.target.dataset.id), e.target.value);
  }
});

productList.addEventListener("click", (e) => {
  if (e.target.classList.contains("delete-btn")) {
    deleteProduct(Number(e.target.dataset.id));
  }
});

// ===== 9. 버튼 연결 =====
document.getElementById("signup-btn").addEventListener("click", signUp);
document.getElementById("login-btn").addEventListener("click", logIn);
logoutBtn.addEventListener("click", logOut);
addProductBtn.addEventListener("click", addProduct);