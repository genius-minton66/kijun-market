const SUPABASE_URL = "https://dyiuekfqpmwotljpmgip.supabase.co";
const SUPABASE_KEY = "sb_publishable_elanuMi2M1KLpKC1vjmX0A_h2gHTpRv";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const nicknameInput = document.getElementById("nickname");
const message = document.getElementById("message");
const userInfo = document.getElementById("user-info");
const logoutBtn = document.getElementById("logout-btn");
const authSection = document.getElementById("auth-section");
const marketSection = document.getElementById("market-section");

function showMessage(text) {
  message.textContent = text;
}

// 회원가입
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

// 로그인
async function logIn() {
  const { error } = await supabaseClient.auth.signInWithPassword({
    email: emailInput.value.trim(),
    password: passwordInput.value
  });
  if (error) showMessage("로그인 실패: " + error.message);
}

// 로그아웃
async function logOut() {
  await supabaseClient.auth.signOut();
}

// 로그인 상태에 따라 화면 바꾸기
async function updateScreen(session) {
  if (session) {
    const { data: profile } = await supabaseClient
      .from("profiles")
      .select("nickname")
      .eq("id", session.user.id)
      .single();

    userInfo.textContent = (profile ? profile.nickname : session.user.email) + "님";
    logoutBtn.hidden = false;
    authSection.hidden = true;
    marketSection.hidden = false;
  } else {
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

document.getElementById("signup-btn").addEventListener("click", signUp);
document.getElementById("login-btn").addEventListener("click", logIn);
logoutBtn.addEventListener("click", logOut);