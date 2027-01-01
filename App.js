import { useState, useEffect, useRef } from "react";
import { supabase } from "./lib/supabase";
import * as Clipboard from "expo-clipboard";
import { Platform } from "react-native";

import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  ScrollView,
  Linking,
  Alert,
  Animated,
    Image,
  RefreshControl,
} from "react-native";

export default function App() {
  // MAIN APP STATE
  const [menuOpen, setMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const [screen, setScreen] = useState("home");
  const [username, setUsername] = useState("");
  const [authUserId, setAuthUserId] = useState(null);
  const [notifications, setNotifications] = useState([]);
const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [copiedBookingCodePlanId, setCopiedBookingCodePlanId] = useState(null);
  const planShine = useRef(new Animated.Value(0)).current;
  const logoGlow = useRef(new Animated.Value(0)).current;
  const homeFade = useRef(new Animated.Value(0)).current;
 const [refreshing, setRefreshing] = useState(false);
const [pullDistance, setPullDistance] = useState(0);
const pullStartY = useRef(0);
const homeScrollPosition = useRef(0);
  // LEAGUE TABLES
const [selectedCompetition, setSelectedCompetition] = useState("PL");
const [leagueStandings, setLeagueStandings] = useState([]);
const [standingsLoading, setStandingsLoading] = useState(false);
const [standingsError, setStandingsError] = useState("");
  
const [paymentLoading, setPaymentLoading] = useState(false);
const [paymentReference, setPaymentReference] = useState("");


// ENABLE REAL PUSH NOTIFICATIONS
const enablePushNotifications = async () => {
  try {
    if (Platform.OS !== "web") {
      window.alert("Push notifications require the website.");
      return;
    }

    if (!("Notification" in window)) {
      window.alert("Notifications are not supported by this browser.");
      return;
    }

    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      window.alert("Your browser does not support push notifications.");
      return;
    }

    if (Notification.permission === "denied") {
      window.alert(
        "Notifications are blocked. Please allow them in your iPhone settings."
      );
      return;
    }

    const permission = await Notification.requestPermission();

    if (permission !== "granted") {
      window.alert("Please allow notifications for LEGIT HUB.");
      return;
    }

    const registration =
      await navigator.serviceWorker.register("/sw.js");

    await navigator.serviceWorker.ready;

    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData?.user) {
      window.alert("Please log in before enabling notifications.");
      return;
    }

    const publicKey =
      "BDycWLbo76v785YfMwBWfBDnKefIQZvSshtanrw2vnMXBzuRUrBwnedwpMZ0fISsiddrM7Y5Ty9DEErokxPIQ5c";

    const padding = "=".repeat((4 - (publicKey.length % 4)) % 4);
    const base64 = (publicKey + padding)
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const rawData = window.atob(base64);
    const applicationServerKey = Uint8Array.from(
      rawData,
      (char) => char.charCodeAt(0)
    );

    let pushSubscription =
      await registration.pushManager.getSubscription();

    if (!pushSubscription) {
      pushSubscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      });
    }

    const { error: saveError } = await supabase
      .from("push_subscriptions")
      .upsert(
        {
          user_id: userData.user.id,
          subscription: pushSubscription.toJSON(),
        },
        { onConflict: "user_id" }
      );

    if (saveError) throw saveError;

    window.alert("LEGIT HUB notifications enabled successfully!");

  } catch (error) {
    console.error("Push notification error:", error);

    window.alert(
      "Notification error: " +
      (error.message || "Could not enable notifications.")
    );
  }
};

  // PLAN GOLD SHINE ANIMATION
useEffect(() => {
  const animation = Animated.loop(
    Animated.sequence([
      Animated.timing(planShine, {
        toValue: 1,
        duration: 2200,
        useNativeDriver: true,
      }),
      Animated.timing(planShine, {
        toValue: 0,
        duration: 0,
        useNativeDriver: true,
      }),
      Animated.delay(1200),
    ])
  );

  animation.start();

  return () => animation.stop();
}, []);
  // LEGIT HUB SOFT GOLD GLOW
useEffect(() => {
  const animation = Animated.loop(
    Animated.sequence([
      Animated.timing(logoGlow, {
        toValue: 1,
        duration: 3000,
        useNativeDriver: true,
      }),
      Animated.timing(logoGlow, {
        toValue: 0,
        duration: 3000,
        useNativeDriver: true,
      }),
    ])
  );

  animation.start();

  return () => animation.stop();
}, []);
  // HOME SCREEN TRANSITION
useEffect(() => {
  if (screen === "home") {
    homeFade.setValue(0);

    Animated.timing(homeFade, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }
}, [screen]);
  // RESTORE LOGIN SESSION AND ADMIN STATUS
  useEffect(() => {
    let mounted = true;

    const loadUserSession = async (session) => {
      if (!mounted) return;

     if (!session) {
  setUsername("");
  setAuthUserId(null);
  setIsAdmin(false);
  return;
}

      const user = session.user;
      setAuthUserId(user.id);

      setUsername(
        user.user_metadata?.username ||
        user.email?.split("@")[0] ||
        "User"
      );

      try {
        const { data: profile, error } = await supabase
          .from("profiles")
          .select("is_admin")
          .eq("id", user.id)
          .single();

        if (!mounted) return;

        if (error) {
          setIsAdmin(false);
          return;
        }

        setIsAdmin(profile?.is_admin === true);
      } catch (error) {
        if (mounted) setIsAdmin(false);
      }
    };

    const restoreSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error) {
        setUsername("");
        setIsAdmin(false);
        return;
      }

      await loadUserSession(data.session);
      if (data.session) {
  await loadNotifications(false);
}
    };

    restoreSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      Promise.resolve().then(() => loadUserSession(session));
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const [selectedDate, setSelectedDate] = useState("Today");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [fullName, setFullName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [authMessageType, setAuthMessageType] = useState("");

  const [reviewPlanType, setReviewPlanType] = useState("Paid");
  const [bookingCode, setBookingCode] = useState("");
  const [planFilter, setPlanFilter] = useState("All");
  const [planSearch, setPlanSearch] = useState("");

  // STAGE 9: AI GENERATOR STATE
  const [aiPlanType, setAiPlanType] = useState("Paid");
  const [aiSelectionCount, setAiSelectionCount] = useState("10");
  const [aiSelections, setAiSelections] = useState([]);
  const [aiMessage, setAiMessage] = useState("");
  const [aiMessageType, setAiMessageType] = useState("");
  const [aiPrepared, setAiPrepared] = useState(false);
  // FIXTURE MANAGER FILTER STATE
const [fixtureDateFilter, setFixtureDateFilter] = useState("Today");
  const [calendarVisible, setCalendarVisible] = useState(false);
const [selectedFixtureDate, setSelectedFixtureDate] = useState("");
const [calendarMonth, setCalendarMonth] = useState(new Date());
const [fixtureLeagueFilter, setFixtureLeagueFilter] = useState("All Leagues");
const [fixtureTeamSearch, setFixtureTeamSearch] = useState("");
const [selectedFixtureIds, setSelectedFixtureIds] = useState([]);
  const [availableFixtures, setAvailableFixtures] = useState([]);
const [fixturesLoading, setFixturesLoading] = useState(false);
const [fixturesMessage, setFixturesMessage] = useState("");
const [selectedFixturePredictions, setSelectedFixturePredictions] = useState({});
  // MANUAL TEAM SEARCH
const [teamSearchQuery, setTeamSearchQuery] = useState("");
const [teamSearchResults, setTeamSearchResults] = useState([]);
const [teamSearchLoading, setTeamSearchLoading] = useState(false);
const [manualHomeTeam, setManualHomeTeam] = useState(null);
const [manualAwayTeam, setManualAwayTeam] = useState(null);

// SAVED TEAMS LIBRARY
const [savedTeams, setSavedTeams] = useState([]);
const [savedTeamSearch, setSavedTeamSearch] = useState("");
const [savedTeamsLoading, setSavedTeamsLoading] = useState(false);
const [newTeamName, setNewTeamName] = useState("");
const [editingTeamId, setEditingTeamId] = useState(null);
  // DATABASE PLAN MANAGEMENT STATE
  const [plans, setPlans] = useState([]);
    // PUBLIC PLANS
const [publicPlans, setPublicPlans] = useState([]);
const [planSubscriberCounts, setPlanSubscriberCounts] = useState({});
  // CUSTOMER TESTIMONIALS
const [testimonials, setTestimonials] = useState([]);
  const [testimonialIndex, setTestimonialIndex] = useState(0);
  const testimonialSlide = useRef(new Animated.Value(0)).current;
const [testimonialsLoading, setTestimonialsLoading] = useState(false);
  const [testimonialName, setTestimonialName] = useState("");
  const [notificationTitle, setNotificationTitle] = useState("");
const [notificationMessage, setNotificationMessage] = useState("");
const [testimonialReview, setTestimonialReview] = useState("");
const [testimonialRating, setTestimonialRating] = useState("5");
const [testimonialMessage, setTestimonialMessage] = useState("");
  const [adminTestimonials, setAdminTestimonials] = useState([]);
  const [expandedPlanId, setExpandedPlanId] = useState(null);
  const [publicPlanDetails, setPublicPlanDetails] = useState(null);
  const [publicPlanDetailsById, setPublicPlanDetailsById] = useState({});
  const [screenshotPlanMatchesById, setScreenshotPlanMatchesById] = useState({});
  const [publicPlanLoading, setPublicPlanLoading] = useState(false);
  const [publicPlanMessage, setPublicPlanMessage] = useState("");
  const [plansLoading, setPlansLoading] = useState(false);
  const [plansMessage, setPlansMessage] = useState("");
  const [plansMessageType, setPlansMessageType] = useState("error");

  const [selectedPlanId, setSelectedPlanId] = useState(null);
  const [planTitle, setPlanTitle] = useState("");
  const [planPrice, setPlanPrice] = useState("0");
  const [planCurrency, setPlanCurrency] = useState("GHS");
  const [planStatus, setPlanStatus] = useState("pending");
const [planColor, setPlanColor] = useState("#1FD655");
  const [planSelections, setPlanSelections] = useState([]);
  const [reviewSelections, setReviewSelections] = useState([]);
const [adminSelections, setAdminSelections] = useState([]);
  const [planAccess, setPlanAccess] = useState(null);
  const [statistics, setStatistics] = useState({
    totalPlans: 0,
    freePlans: 0,
    paidPlans: 0,
    totalUnlocks: 0,
  });

  

const theme = darkMode
  ? {
      background: "#070B14",
      header: "#070B14",
      menu: "#0B1220",
      card: "#0B1220",
      text: "#FFFFFF",
      muted: "#B8CBE3",
      border: "#263449",
      accent: "#E9B949",
      input: "#101A2C",
      freePlan: "#1FD655",
      paidPlan: "#8B5CF6",
      recovery: "#FF2C2C",
    }
  : {
      background: "#F1F6FD",
      header: "#070B14",
      menu: "#E3EEFC",
      card: "#FFFFFF",
      text: "#102A43",
      muted: "#607D9B",
      border: "#B8D0ED",
      accent: "#E9B949",
      input: "#EDF4FD",
      freePlan: "#1FD655",
      paidPlan: "#8B5CF6",
      recovery: "#FF2C2C",
    };



  const styles = createStyles(theme);
const menuItems = [
  "Admin",
  "Create Account",
  "Login",
  "LEAGUE TABLES",
  "Support",
];
  
  
const dashboardItems = [
  {
    title: "AI PREDICTION GENERATOR",
    description: "Generate football predictions and review AI suggestions.",
    icon: "✦",
    screen: "aiGenerator",
  },
  {
    title: "MANAGE PLANS",
    description: "View, organize and manage free and paid plans.",
    icon: "▤",
    screen: "managePlans",
  },
  {
    title: "REVIEW & PUBLISH",
    description: "Review predictions, set booking codes and publish plans.",
    icon: "✓",
    screen: "reviewPlans",
  },
  {
    title: "STATISTICS",
    description: "View website activity and performance statistics.",
    icon: "▥",
    screen: "statistics",
  },
  {
    title: "CUSTOMER TESTIMONIALS",
    description: "Add, approve and delete customer reviews.",
    icon: "★",
    screen: "manageTestimonials",
  },
  {
    title: "SEND NOTIFICATIONS",
    description: "Send announcements and updates to customers.",
    icon: "🔔",
    screen: "manageNotifications",
  },
];
  
  const clearAuthForm = () => {
    setFullName("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setAuthMessage("");
    setAuthMessageType("");
  };

  const openAuthScreen = (destination) => {
    clearAuthForm();
    setScreen(destination);
    setMenuOpen(false);
  };

 const handleMenu = (item) => {
  setMenuOpen(false);

  if (item === "Admin") {
    setEmail("");
    setPassword("");
    setShowPassword(false);
    setScreen("adminLogin");
  }

  if (item === "Create Account") openAuthScreen("signUp");
  if (item === "Login") openAuthScreen("login");
  if (item === "LEAGUE TABLES") setScreen("leagueTables");
  if (item === "Support") setScreen("support");
};
  const goHome = () => {
    setScreen("home");
    setMenuOpen(false);
    clearAuthForm();
  };

  // TELEGRAM SUPPORT
  const openSupportTelegram = async () => {
    try {
      await Linking.openURL("https://t.me/BIGBLAKK25");
    } catch (error) {
      Alert.alert(
        "Unable to open Telegram",
        "Please try again or search for @BIGBLAKK25 on Telegram."
      );
    }
  };

  const showAuthMessage = (message, type = "error") => {
    setAuthMessage(message);
    setAuthMessageType(type);
  };

  
  const handleSignUp = async () => {
    setAuthMessage("");
    setAuthMessageType("");

    if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
      showAuthMessage("Please complete all fields.");
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email.trim())) {
      showAuthMessage("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      showAuthMessage("Your password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      showAuthMessage("Your passwords do not match.");
      return;
    }

    try {
      const { error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            username: fullName.trim(),
          },
        },
      });

      if (error) throw error;

      showAuthMessage(
        "Account registration successful! Check your email if confirmation is required.",
        "success"
      );
    } catch (error) {
      showAuthMessage(error.message || "Account registration failed.");
    }
  };

const handleLogin = async () => {
  setAuthMessage("");
  setAuthMessageType("");

  if (!email.trim() || !password) {
    showAuthMessage("Please enter your email and password.");
    return;
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailPattern.test(email.trim())) {
    showAuthMessage("Please enter a valid email address.");
    return;
  }

  try {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error) throw error;

    setScreen("home");
    showAuthMessage("Login successful!", "success");
  } catch (error) {
    showAuthMessage(error.message || "Login failed.");
  }
};
  
const handleLogout = async () => {
  try {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;

    setEmail("");
    setPassword("");
    setUsername("");
    setIsAdmin(false);
    setScreen("login");
    showAuthMessage("You have logged out successfully.", "success");
  } catch (error) {
    showAuthMessage(error.message || "Logout failed.");
  }
};
const handleAdminLogin = async () => {
  setAuthMessage("");
  setAuthMessageType("");

  if (!email.trim() || !password) {
    showAuthMessage("Enter your admin email and password.");
    return;
  }

  showAuthMessage("Checking admin login...", "success");

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error) throw error;
    showAuthMessage("Login successful. Checking admin permissions...", "success");

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("is_admin")
      .eq("id", data.user.id)
      .single();
    
    showAuthMessage("Admin permission check completed.", "success");

    if (profileError) throw profileError;
    
    showAuthMessage(
  "Admin status: " + String(profile?.is_admin),
  "success"
);

    if (profile?.is_admin !== true) {
      await supabase.auth.signOut();
      setIsAdmin(false);
      setUsername("");
      showAuthMessage("Access denied. You are not an administrator.");
      return;
    }

    setIsAdmin(true);

    setUsername(
      data.user.user_metadata?.username ||
      data.user.email?.split("@")[0] ||
      "Admin"
    );

    setEmail("");
    setPassword("");
    setScreen("adminDashboard");
    showAuthMessage("Opening Admin Dashboard...", "success");
    showAuthMessage("Admin login successful!", "success");

  } catch (error) {
    await supabase.auth.signOut();
    setIsAdmin(false);
    showAuthMessage(error.message || "Admin login failed.");
  }
};

 // TRANSFER SELECTED FIXTURES TO REVIEW & PUBLISH
const prepareAiSelections = () => {
  if (selectedFixtureIds.length < 1 || selectedFixtureIds.length > 45) {
    setAiMessage("Select between 1 and 45 matches first.");
    setAiMessageType("error");
    return;
  }

  const newSelections = selectedFixtureIds.map((fixtureId) => {
    const fixture = availableFixtures.find(
      (item) => item.fixtureId === fixtureId
    );

    const details = selectedFixturePredictions[fixtureId] || {};

    return {
      id: "",
      fixture_id:
        typeof fixture?.fixtureId === "number"
          ? fixture.fixtureId
          : null,
      league_id: fixture?.leagueId || null,
      season: fixture?.season || null,
      kickoff_at: fixture?.date || null,

      home_team: fixture?.homeTeam || "",
      away_team: fixture?.awayTeam || "",

      match: fixture
        ? `${fixture.homeTeam} vs ${fixture.awayTeam}`
        : "",

      home_team_crest: fixture?.homeTeamCrest || "",
      away_team_crest: fixture?.awayTeamCrest || "",

      prediction: details.prediction || "",
    };
  });

  setReviewSelections(newSelections);
  setScreen("reviewPublish");
};
// LOAD FOOTBALL FIXTURES
const loadFootballFixtures = async () => {
  try {
    setFixturesLoading(true);
    setFixturesMessage("Loading football fixtures...");

    let date = selectedFixtureDate;

    if (!date) {
      const today = new Date();

      if (fixtureDateFilter === "Tomorrow") {
        today.setDate(today.getDate() + 1);
      }

      date = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0"),
      ].join("-");
    }

    // DO NOT LOAD FIXTURES FOR PAST DATES
    const currentDate = new Date();
    const todayDate = [
      currentDate.getFullYear(),
      String(currentDate.getMonth() + 1).padStart(2, "0"),
      String(currentDate.getDate()).padStart(2, "0"),
    ].join("-");

    if (date < todayDate) {
      setAvailableFixtures([]);
      setSelectedFixtureIds([]);
      setSelectedFixturePredictions({});
      setFixturesMessage("NO CURRENT FIXTURES AVAILABLE.");
      return;
    }

    const { data, error } = await supabase.functions.invoke(
      "football-fixtures",
      {
        body: { date },
      }
    );

    if (error) throw error;
    if (data?.error) throw new Error(data.error);

    const fixtures = Array.isArray(data?.fixtures)
      ? data.fixtures
      : [];

    setAvailableFixtures(fixtures);
    setSelectedFixtureIds([]);
    setSelectedFixturePredictions({});

    setFixturesMessage(
      fixtures.length > 0
        ? `${fixtures.length} fixtures loaded successfully.`
        : "No fixtures found for this date."
    );
  } catch (error) {
    setFixturesMessage(
      error.message || "Unable to load football fixtures."
    );
  } finally {
    setFixturesLoading(false);
  }
};
  
// LOAD LEAGUE STANDINGS
const loadLeagueStandings = async (competition = selectedCompetition) => {
  setStandingsLoading(true);
  setStandingsError("");

  try {
    const { data, error } = await supabase.functions.invoke(
      "football-standings",
      {
        body: { competition },
      }
    );

    if (error) throw error;
    if (data?.error) throw new Error(data.error);

    const table = data?.standings?.find(
      (item) => item.type === "TOTAL"
    )?.table;

    setLeagueStandings(Array.isArray(table) ? table : []);

    if (!Array.isArray(table) || table.length === 0) {
      setStandingsError(
        "No league standings available for this competition."
      );
    }
  } catch (error) {
    setLeagueStandings([]);
    setStandingsError(
      error.message || "Unable to load league standings."
    );
  } finally {
    setStandingsLoading(false);
  }
};
// AUTOMATIC LEAGUE TABLE REFRESH
useEffect(() => {
  if (screen !== "leagueTables") return;

  loadLeagueStandings(selectedCompetition);

  const refreshInterval = setInterval(() => {
    loadLeagueStandings(selectedCompetition);
  }, 5 * 60 * 1000);

  return () => clearInterval(refreshInterval);
}, [screen, selectedCompetition]);

// SEARCH FOOTBALL TEAMS
const searchFootballTeams = async () => {
  const query = teamSearchQuery.trim();

  if (query.length < 2) {
    setAiMessage("Enter at least two characters to search.");
    setAiMessageType("error");
    return;
  }

  try {
    setTeamSearchLoading(true);
    setTeamSearchResults([]);

    const offsets = [0, 500, 1000];

    const responses = await Promise.all(
      offsets.map((offset) =>
        supabase.functions.invoke("search-teams", {
          body: {
            query,
            offset,
          },
        })
      )
    );

    let allTeams = [];

    for (const response of responses) {
      if (response.error) throw response.error;
      if (response.data?.error) {
        throw new Error(response.data.error);
      }

      const teams = Array.isArray(response.data?.teams)
        ? response.data.teams
        : [];

      allTeams = [...allTeams, ...teams];
    }

    // REMOVE DUPLICATE TEAMS
    const uniqueTeams = Array.from(
      new Map(
        allTeams.map((team) => [
          team.id || team.team_id || team.name,
          team,
        ])
      ).values()
    );

    setTeamSearchResults(uniqueTeams);

    setAiMessage(
      uniqueTeams.length > 0
        ? `${uniqueTeams.length} teams found. Choose your teams below.`
        : "No matching teams found. Try another name."
    );

    setAiMessageType(
      uniqueTeams.length > 0 ? "success" : "info"
    );
  } catch (error) {
    setAiMessage(
      error.message || "Unable to search teams."
    );
    setAiMessageType("error");
  } finally {
    setTeamSearchLoading(false);
  }
};
  // LOAD SAVED TEAMS
const loadSavedTeams = async () => {
  try {
    setSavedTeamsLoading(true);

    const { data, error } = await supabase
      .from("teams")
      .select("*")
      .order("name", { ascending: true });

    if (error) throw error;

    const formattedTeams = (data || []).map((team) => ({
      id: team.id,
      teamId: team.team_id || `saved-${team.id}`,
      name: team.name,
      crest: team.crest || null,
    }));

    setSavedTeams(formattedTeams);
  } catch (error) {
    setAiMessage(error.message || "Unable to load saved teams.");
    setAiMessageType("error");
  } finally {
    setSavedTeamsLoading(false);
  }
};

// SAVE OR UPDATE TEAM
const saveTeam = async () => {
  const name = newTeamName.trim();

  if (!name) {
    setAiMessage("Please enter a team name.");
    setAiMessageType("error");
    return;
  }

  try {
    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError) throw userError;

    if (!userData?.user) {
      throw new Error("Please log in first.");
    }

    if (editingTeamId) {
      const { error } = await supabase
        .from("teams")
        .update({ name })
        .eq("id", editingTeamId);

      if (error) throw error;
    } else {
      const { error } = await supabase
        .from("teams")
        .insert({
          name,
          crest: null,
          team_id: null,
          created_by: userData.user.id,
        });

      if (error) throw error;
    }

    setNewTeamName("");
    setEditingTeamId(null);

    await loadSavedTeams();

    setAiMessage(
      editingTeamId
        ? "Team updated successfully."
        : "Team saved successfully."
    );
    setAiMessageType("success");
  } catch (error) {
    setAiMessage(error.message || "Unable to save team.");
    setAiMessageType("error");
  }
};

// EDIT SAVED TEAM
const editSavedTeam = (team) => {
  setNewTeamName(team.name);
  setEditingTeamId(team.id);
};

// DELETE SAVED TEAM
const deleteSavedTeam = async (teamId) => {
  try {
    const { error } = await supabase
      .from("teams")
      .delete()
      .eq("id", teamId);

    if (error) throw error;

    await loadSavedTeams();

    setAiMessage("Team deleted successfully.");
    setAiMessageType("success");
  } catch (error) {
    setAiMessage(error.message || "Unable to delete team.");
    setAiMessageType("error");
  }
};
// LOAD SAVED TEAMS WHEN MANAGER OPENS
useEffect(() => {
  if (screen === "aiGenerator") {
    loadSavedTeams();
  }
}, [screen]);
  // ADD MANUAL FIXTURE
const addManualFixture = () => {
  if (!manualHomeTeam || !manualAwayTeam) {
    setAiMessage("Please select both a home team and an away team.");
    setAiMessageType("error");
    return;
  }

  if (manualHomeTeam.teamId === manualAwayTeam.teamId) {
    setAiMessage("Please choose two different teams.");
    setAiMessageType("error");
    return;
  }

  const fixtureId = `manual-${Date.now()}`;

  const newFixture = {
    fixtureId,
    homeTeam: manualHomeTeam.name,
    awayTeam: manualAwayTeam.name,
    homeTeamCrest: manualHomeTeam.crest,
    awayTeamCrest: manualAwayTeam.crest,
    homeTeamId: manualHomeTeam.teamId,
    awayTeamId: manualAwayTeam.teamId,
    league: "Manual Fixture",
    country: "Manually Added",
    status: "SCHEDULED",
  };

  setAvailableFixtures((previous) => [
    newFixture,
    ...previous,
  ]);

  setSelectedFixtureIds((previous) => [
    ...previous,
    fixtureId,
  ]);

  setManualHomeTeam(null);
  setManualAwayTeam(null);
  setTeamSearchResults([]);

  setAiMessage("Manual fixture added and selected successfully.");
  setAiMessageType("success");
};
const requestAiGeneration = async () => {
  Alert.alert("TEST", "The AI Generate button is working.");
};

  const filters = ["All", "Free", "Paid"];
  
    // AUTOMATICALLY LOAD ADMIN DATA
  useEffect(() => {
    if (!isAdmin) return;

   if (screen === "managePlans" || screen === "reviewPlans") {
  loadPlans();
  loadAdminSelections();
} 

    if (screen === "statistics") {
      loadStatistics();
    }
  }, [screen, isAdmin]);
  
  // LOAD PLANS FROM SUPABASE
  const loadPlans = async () => {
    setPlansLoading(true);
    setPlansMessage("");

    try {
      const { data, error } = await supabase
        .from("plans")
        .select("id, title, plan_type, price, currency, status, created_at")
        .neq("status", "archived")
        .order("created_at", { ascending: false });

      if (error) throw error;

      setPlans(data || []);
    } catch (error) {
      setPlansMessage(error.message || "Unable to load plans.");
      setPlansMessageType("error");
    } finally {
      setPlansLoading(false);
    }
  };
  
// LOAD MATCH PREDICTIONS FOR ADMIN
const loadAdminSelections = async () => {
  try {
    const { data, error } = await supabase
      .from("plan_selections")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error) throw error;

    setAdminSelections(data || []);
  } catch (error) {
    console.log("ADMIN SELECTIONS ERROR:", error.message);
  }
};
  
// REFRESH AUTOMATIC FOOTBALL MATCH STATUSES
const refreshFootballLiveStatus = async () => {
  try {
    const { data, error } = await supabase.functions.invoke(
      "football-live-status",
      {
        body: {},
      }
    );

    if (error) throw error;
    if (data?.error) throw new Error(data.error);

    console.log("LIVE STATUS UPDATE:", data);

    await loadAdminSelections();

    setPlansMessage("Football match statuses updated successfully.");
    setPlansMessageType("success");
  } catch (error) {
    console.log("LIVE STATUS ERROR:", error.message);
    setPlansMessage(error.message || "Unable to update match statuses.");
    setPlansMessageType("error");
  }
};

// ADMIN MANUALLY MARKS A PREDICTION
const markPredictionResult = async (selectionId, result) => {
  try {
    const { error } = await supabase.rpc("admin_mark_prediction", {
      p_selection_id: selectionId,
      p_result: result,
    });

    if (error) throw error;

    setAdminSelections((previous) =>
      previous.map((selection) =>
        selection.id === selectionId
          ? { ...selection, settlement_status: result }
          : selection
      )
    );

    setPlansMessage(`Prediction successfully marked ${result.toUpperCase()}.`);
    setPlansMessageType("success");
  } catch (error) {
    setPlansMessage(error.message || "Unable to update prediction.");
    setPlansMessageType("error");
  }
};

 // DELETE OR ARCHIVE PLAN
const deletePlan = async (plan) => {
  const confirmed = window.confirm(
    `Are you sure you want to remove "${plan.title}"?`
  );

  if (!confirmed) return;

  setPlansLoading(true);
  setPlansMessage("");

  try {
    const { data, error } = await supabase.rpc(
      "admin_delete_plan",
      {
        p_plan_id: plan.id,
      }
    );

    if (error) throw error;

    await loadPlans();

    if (data === "archived") {
      setPlansMessage(
        "PLAN ARCHIVED. Payment and unlock records have been preserved."
      );
    } else {
      setPlansMessage("PLAN DELETED SUCCESSFULLY.");
    }

    setPlansMessageType("success");
  } catch (error) {
    setPlansMessage(
      error.message || "Unable to delete plan."
    );
    setPlansMessageType("error");
  } finally {
    setPlansLoading(false);
  }
};
// LOAD PUBLISHED PLANS, MATCHES AND SUBSCRIBER COUNTS
const loadPublicPlans = async () => {
  setPublicPlanLoading(true);
  setPublicPlanMessage("");

  try {
    const { data, error } = await supabase
      .from("plans")
 .select("id, title, plan_type, price, currency, status, created_at, plan_color")
      .eq("status", "published")
      .order("created_at", { ascending: false });

    if (error) throw error;

    const plansList = data || [];
    setPublicPlans(plansList);

    // LOAD SUBSCRIBER COUNTS
    const {
      data: countsData,
      error: countsError,
    } = await supabase.rpc("get_plan_subscriber_counts");

    if (countsError) throw countsError;

    const counts = {};

    (countsData || []).forEach((item) => {
      counts[item.plan_id] = {
        paid: Number(item.paid_count || 0),
        free: Number(item.free_count || 0),
      };
    });

    setPlanSubscriberCounts(counts);

  // LOAD PLAN MATCHES
const details = {};
const screenshotMatches = {};

await Promise.all(
  plansList.map(async (plan) => {

    // NORMAL HOME SCREEN ACCESS
    const {
      data: planData,
      error: planError,
    } = await supabase.rpc("get_plan_access", {
      p_plan_id: plan.id,
    });

    if (planError) throw planError;

    details[plan.id] = planData;

    // PUBLIC MATCH INFORMATION FOR SCREENSHOT MODE
    const {
      data: matchesData,
      error: matchesError,
    } = await supabase.rpc("get_public_plan_matches", {
      p_plan_id: plan.id,
    });

    if (matchesError) throw matchesError;

    screenshotMatches[plan.id] = matchesData || [];
  })
);

setPublicPlanDetailsById(details);
setScreenshotPlanMatchesById(screenshotMatches);

  } catch (error) {
    setPublicPlanMessage(
      error.message || "Unable to load available plans."
    );
  } finally {
    setPublicPlanLoading(false);
  }
};
 // LOAD CUSTOMER NOTIFICATIONS
const loadNotifications = async (markAsRead = true) => {
  setNotificationsLoading(true);

  try {
    const { data: userData } = await supabase.auth.getUser();
    const userId = userData?.user?.id;

    if (!userId) {
      setNotifications([]);
      setUnreadNotifications(0);
      return;
    }

    const { data, error } = await supabase
      .from("notifications")
      .select("id, title, message, created_at")
      .gte(
        "created_at",
        new Date(Date.now() - 30 * 60 * 1000).toISOString()
      )
      .order("created_at", { ascending: false });

    if (error) throw error;

    const notificationList = data || [];
    setNotifications(notificationList);

    if (notificationList.length === 0) {
      setUnreadNotifications(0);
      return;
    }

    const { data: readData, error: readError } = await supabase
      .from("notification_reads")
      .select("notification_id")
      .eq("user_id", userId)
      .in("notification_id", notificationList.map(item => item.id));

    if (readError) throw readError;

    const readIds = new Set(
      (readData || []).map(item => item.notification_id)
    );

    const unreadItems = notificationList.filter(
      item => !readIds.has(item.id)
    );

    setUnreadNotifications(unreadItems.length);

    if (markAsRead && unreadItems.length > 0) {
      const { error: markReadError } = await supabase
        .from("notification_reads")
        .insert(
          unreadItems.map(item => ({
            notification_id: item.id,
            user_id: userId,
          }))
        );

      if (markReadError) throw markReadError;

      setUnreadNotifications(0);
    }

  } catch (error) {
    console.log("Notification loading error:", error.message);
  } finally {
    setNotificationsLoading(false);
  }
};
  // LEGIT HOME PULL-TO-REFRESH
const handleHomeRefresh = async () => {
  setRefreshing(true);

  try {
    // UPDATE FOOTBALL MATCH STATUSES
    try {
      const { data, error } = await supabase.functions.invoke(
        "football-live-status",
        { body: {} }
      );

      if (error) throw error;
      if (data?.error) throw new Error(data.error);
    } catch (error) {
      console.log("Football refresh error:", error.message);
    }

    // RELOAD CUSTOMER DATA
    await Promise.all([
      loadPublicPlans(),
      loadNotifications(false),
    ]);

  } catch (error) {
    console.log("LEGIT refresh error:", error.message);
  } finally {
    setRefreshing(false);
  }
};
// LOAD APPROVED CUSTOMER TESTIMONIALS
const loadTestimonials = async () => {
  setTestimonialsLoading(true);

  try {
    const { data, error } = await supabase
      .from("testimonials")
      .select("id, customer_name, review_text, rating, created_at")
      .eq("approved", true)
      .order("created_at", { ascending: false });

    if (error) throw error;

    setTestimonials(data || []);
  } catch (error) {
    console.log("TESTIMONIAL ERROR:", error.message);
  } finally {
    setTestimonialsLoading(false);
  }
};
  
// SEND CUSTOMER NOTIFICATION + REAL PUSH
const sendNotification = async () => {
  if (!notificationTitle.trim() || !notificationMessage.trim()) {
    alert("Please enter a title and message.");
    return;
  }

  try {
    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData?.user) {
      alert("Please log in first.");
      return;
    }

    const title = notificationTitle.trim();
    const message = notificationMessage.trim();

    // SAVE IN-APP NOTIFICATION
    const { error: notificationError } = await supabase
      .from("notifications")
      .insert({
        title,
        message,
        target_user_id: null,
      });

    if (notificationError) throw notificationError;

    // SEND REAL PUSH NOTIFICATION
    const { data: pushData, error: pushError } =
      await supabase.functions.invoke("send-push", {
        body: {
          title,
          message,
          url: "/",
        },
      });

    setNotificationTitle("");
    setNotificationMessage("");

    if (pushError) {
      console.error("Push notification failed:", pushError);
      alert(
        "In-app notification saved, but push notification failed: " +
        (pushError.message || "Unknown error")
      );
      return;
    }

    console.log("Push notification response:", pushData);

    alert("Notification sent successfully!");

  } catch (error) {
    console.error("Notification error:", error);
    alert(error.message || "Could not send notification.");
  }
};

// LOAD ALL TESTIMONIALS FOR ADMIN
const loadAdminTestimonials = async () => {
  try {
    const { data, error } = await supabase
      .from("testimonials")
      .select("id, customer_name, review_text, rating, approved, created_at")
      .order("created_at", { ascending: false });

    if (error) throw error;

    setAdminTestimonials(data || []);
  } catch (error) {
    setTestimonialMessage(
      error.message || "Unable to load admin reviews."
    );
  }
};

// ADD CUSTOMER TESTIMONIAL
const addTestimonial = async () => {
  if (!testimonialName.trim() || !testimonialReview.trim()) {
    setTestimonialMessage("Enter the customer name and review.");
    return;
  }

  try {
    setTestimonialMessage("Saving review...");

    const { error } = await supabase
      .from("testimonials")
      .insert({
        customer_name: testimonialName.trim(),
        review_text: testimonialReview.trim(),
        rating: Number(testimonialRating),
        approved: false,
      });

    if (error) throw error;

    setTestimonialName("");
    setTestimonialReview("");
    setTestimonialRating("5");
    setTestimonialMessage("Review added successfully. Awaiting approval.");

    await loadAdminTestimonials();
  } catch (error) {
    setTestimonialMessage(
      error.message || "Unable to save review."
    );
  }
};
// CUSTOMER SUBMITS TESTIMONIAL
const submitCustomerTestimonial = async () => {
  if (!testimonialName.trim() || !testimonialReview.trim()) {
    setTestimonialMessage("Please enter your name and review.");
    return;
  }

  try {
    setTestimonialMessage("Submitting your review...");

    const { error } = await supabase
      .from("testimonials")
      .insert({
        customer_name: testimonialName.trim(),
        review_text: testimonialReview.trim(),
        rating: Number(testimonialRating),
        approved: false,
      });

    if (error) throw error;

    setTestimonialName("");
    setTestimonialReview("");
    setTestimonialRating("5");
    setTestimonialMessage("Thank you! Your review is awaiting approval.");
  } catch (error) {
    setTestimonialMessage(error.message || "Unable to submit review.");
  }
};
// APPROVE CUSTOMER TESTIMONIAL
const approveTestimonial = async (id) => {
  try {
    const { error } = await supabase
      .from("testimonials")
      .update({ approved: true })
      .eq("id", id);

    if (error) throw error;

    await loadAdminTestimonials();
    await loadTestimonials();

    setTestimonialMessage("Customer review approved successfully.");
  } catch (error) {
    setTestimonialMessage(
      error.message || "Unable to approve review."
    );
  }
};

 // DELETE CUSTOMER TESTIMONIAL
const deleteTestimonial = async (id) => {
  const confirmed = window.confirm(
    "Are you sure you want to delete this review?"
  );

  if (!confirmed) return;

  try {
    const { error } = await supabase
      .from("testimonials")
      .delete()
      .eq("id", id);

    if (error) throw error;

    await loadAdminTestimonials();
    await loadTestimonials();

    setTestimonialMessage("Review deleted successfully.");
  } catch (error) {
    setTestimonialMessage(
      error.message || "Unable to delete review."
    );
  }
};

// AUTOMATICALLY LOAD PLANS AND TESTIMONIALS
useEffect(() => {
  loadPublicPlans();
  loadTestimonials();
}, []);
  // AUTOMATIC BACKGROUND PLAN REFRESH
useEffect(() => {
  const refreshPlans = setInterval(() => {
    loadPublicPlans();
  }, 60000);

  return () => clearInterval(refreshPlans);
}, []);
  // AUTOMATIC TESTIMONIAL SLIDER
useEffect(() => {
  if (testimonials.length <= 1) return;

  const slider = setInterval(() => {
    Animated.timing(testimonialSlide, {
      toValue: -420,
      duration: 2500,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished) return;

      setTestimonialIndex((current) =>
        (current + 1) % testimonials.length
      );

      testimonialSlide.setValue(0);
    });
  }, 5000);

  return () => {
    clearInterval(slider);
    testimonialSlide.stopAnimation();
  };
}, [testimonials.length, testimonialSlide]);
// VERIFY PAYSTACK PAYMENT WHEN CUSTOMER RETURNS
useEffect(() => {
  const verifyPaystackPayment = async () => {
    try {
      const returnUrl = await Linking.getInitialURL();

      if (!returnUrl) return;

      const url = new URL(returnUrl);
      const reference =
        url.searchParams.get("reference") ||
        url.searchParams.get("trxref");

      if (!reference) return;

      setPaymentLoading(true);
      setPublicPlanMessage("Verifying your payment...");

      const { data, error } = await supabase.functions.invoke(
        "paystack-verify",
        {
          body: { reference },
        }
      );

      if (error) throw error;

      if (!data?.success || !data?.plan_id) {
        throw new Error(
          data?.message || "Payment could not be verified."
        );
      }

      setExpandedPlanId(data.plan_id);
      await loadPublicPlans();

      setPublicPlanMessage(
        "Payment successful! Your plan is now unlocked."
      );

    } catch (error) {
      setPublicPlanMessage(
        error.message || "Payment verification failed."
      );
    } finally {
      setPaymentLoading(false);
    }
  };

  verifyPaystackPayment();
}, []);

// START PAYSTACK PAYMENT
const startPaystackPayment = async (plan) => {
  if (paymentLoading) return;

  setPaymentLoading(true);
  setPublicPlanMessage("");

  try {
    const { data, error } = await supabase.functions.invoke(
      "paystack-initialize-",
      {
        body: {
          plan_id: plan.id,
        },
      }
    );

    if (error) {
      let errorMessage = error.message;

      try {
        const errorData = await error.context.json();
        errorMessage =
          errorData.error || errorData.message || errorMessage;
      } catch (e) {}

      throw new Error(errorMessage);
    }

    if (!data?.authorization_url || !data?.reference) {
      throw new Error(
        data?.error || "Unable to start payment. Please try again."
      );
    }

    setPaymentReference(data.reference);

    // REDIRECT WEBSITE TO PAYSTACK
    if (typeof window !== "undefined") {
      window.location.href = data.authorization_url;
    } else {
      await Linking.openURL(data.authorization_url);
    }

  } catch (error) {
    setPublicPlanMessage(
      error.message || "Unable to start payment."
    );

    setPaymentLoading(false);
  }
};

  // OPEN A PLAN AND LOAD ITS DETAILS
  const openPublicPlan = async (plan) => {
    setExpandedPlanId(plan.id);
    setPublicPlanDetails(null);
    setPublicPlanMessage("");
    setPublicPlanLoading(true);

    try {
      const { data, error } = await supabase.rpc(
        "get_plan_access",
        {
          p_plan_id: plan.id,
        }
      );

      if (error) throw error;

      setPublicPlanDetails(data);
    } catch (error) {
      setPublicPlanMessage(
        error.message || "Unable to open this plan."
      );
    } finally {
      setPublicPlanLoading(false);
    }
  };
      
// COPY PLAN BOOKING CODE
const copyPlanBookingCode = async (code, planId, isFree = false) => {
  if (!authUserId) {
    setPublicPlanMessage(
      "Please create an account or log in to access booking codes."
    );
    return;
  }

  if (!code || !code.trim()) {
    setPublicPlanMessage("No booking code is available.");
    return;
  }

  try {
    // COPY IMMEDIATELY AFTER BUTTON TAP
    const copyPromise =
      Platform.OS === "web" &&
      typeof navigator !== "undefined" &&
      navigator.clipboard?.writeText
        ? navigator.clipboard.writeText(code.trim())
        : Clipboard.setStringAsync(code.trim());

    await copyPromise;

    setCopiedBookingCodePlanId(planId);

    setPublicPlanMessage("Booking code copied successfully!");

    // REGISTER FREE PLAN SUBSCRIBER
    if (isFree) {
      const { error } = await supabase
        .from("free_plan_subscribers")
        .insert({
          plan_id: planId,
          user_id: authUserId,
        });

      if (error && error.code !== "23505") {
        console.log("SUBSCRIBER REGISTRATION ERROR:", error);
        setPublicPlanMessage(
          "Booking code copied, but subscription registration failed."
        );
      }
    }

    setTimeout(() => {
      setCopiedBookingCodePlanId(null);
    }, 2500);

  } catch (error) {
    console.log("BOOKING CODE ERROR:", error);

    setPublicPlanMessage(
      error?.message || "Unable to copy booking code."
    );
  }
};
// SAVE OR UPDATE A PLAN
const savePlan = async () => {
  if (!planTitle.trim()) {
    setPlansMessage("Enter a plan title.");
    setPlansMessageType("error");
    return;
  }

  const type = reviewPlanType.toLowerCase();
  const price = type === "free" ? 0 : Number(planPrice);

  if (type === "paid" && (!Number.isFinite(price) || price <= 0)) {
    setPlansMessage("Enter a valid paid plan price.");
    setPlansMessageType("error");
    return;
  }

  setPlansLoading(true);
  setPlansMessage("");

  try {
    const { data, error } = await supabase.rpc("admin_save_plan", {
      p_plan_id: selectedPlanId,
      p_title: planTitle.trim(),
      p_plan_type: type,
      p_price: price,
      p_currency: "GHS",
      p_booking_code: bookingCode.trim() || null,
      p_status: planStatus,
    });

    if (error) throw error;

    const { error: colorError } = await supabase.rpc(
  "admin_set_plan_color",
  {
    p_plan_id: data,
    p_plan_color: planColor,
  }
);

if (colorError) throw colorError;

    setSelectedPlanId(data);
    setPlansMessage("Plan saved successfully.");
    setPlansMessageType("success");

    await loadPlans();
  } catch (error) {
    setPlansMessage(error.message || "Unable to save plan.");
    setPlansMessageType("error");
  } finally {
    setPlansLoading(false);
  }
};
 
  // SAVE AND PUBLISH COMPLETE PLAN SECURELY
  const saveAndPublishPlan = async () => {
    const selectionsToSave =
      reviewSelections.length > 0
        ? reviewSelections
        : aiSelections;

    if (!planTitle.trim()) {
      setPlansMessage("Enter a plan title.");
      setPlansMessageType("error");
      return;
    }

    if (
      !Array.isArray(selectionsToSave) ||
      selectionsToSave.length < 1 ||
      selectionsToSave.length > 45
    ) {
      setPlansMessage("Add between 1 and 45 selections.");
      setPlansMessageType("error");
      return;
    }

    if (!bookingCode.trim()) {
      setPlansMessage("Enter the booking code.");
      setPlansMessageType("error");
      return;
    }

    setPlansLoading(true);
    setPlansMessage("");

    try {
      const type = reviewPlanType.toLowerCase();
      const price = type === "free" ? 0 : Number(planPrice);

      if (
        type === "paid" &&
        (!Number.isFinite(price) || price <= 0)
      ) {
        throw new Error("Enter a valid paid plan price.");
      }

      const { data, error } = await supabase.rpc(
        "admin_publish_plan",
        {
          p_plan_id: selectedPlanId,
          p_title: planTitle.trim(),
          p_plan_type: type,
          p_price: price,
          p_currency: "GHS",
          p_booking_code: bookingCode.trim(),
          p_selections: selectionsToSave,
        }
      );

      if (error) throw error;
      const { error: colorError } = await supabase.rpc(
  "admin_set_plan_color",
  {
    p_plan_id: selectedPlanId || data,
    p_plan_color: planColor,
  }
);

if (colorError) throw colorError;

      setSelectedPlanId(null);
setPlanStatus("published");
      setPlansMessage(
        "Plan and all selections published successfully!"
      );
      setPlansMessageType("success");

      await loadPlans();
      await loadStatistics();
      await loadPublicPlans();
    } catch (error) {
      setPlansMessage(
        error.message || "Unable to publish the plan."
      );
      setPlansMessageType("error");
    } finally {
      setPlansLoading(false);
    }
  };

// LOAD A PLAN FOR EDITING
const editPlan = async (plan) => {
  setSelectedPlanId(plan.id);
  setPlanTitle(plan.title || "");
  setPlanPrice(String(plan.price ?? 0));
  setPlanCurrency(plan.currency || "GHS");
  setPlanStatus(plan.status || "pending");
  setPlanColor(plan.plan_color || "#1FD655");

  setReviewPlanType(
    plan.plan_type === "free" ? "Free" : "Paid"
  );

  setPlansLoading(true);

  try {
    const { data, error } = await supabase.rpc("get_plan_access", {
      p_plan_id: plan.id,
    });

    if (error) throw error;

    setBookingCode(data?.booking_code || "");
    setPlanAccess(data);

    const loadedSelections = (data?.selections || []).map(
  (selection) => ({
    ...selection,
    id: selection.id,
    match:
      selection.match_name ||
      `${selection.home_team || ""} vs ${selection.away_team || ""}`,
    prediction: selection.prediction || "",
    confidence: selection.confidence || "",
    analysis: selection.analysis || "",
  })
);

    setReviewSelections(loadedSelections);
    setAiSelections([]);

    setPlansMessage(
      loadedSelections.length > 0
        ? "Plan and selections loaded for editing."
        : "Plan loaded. Add your selections."
    );
    setPlansMessageType("success");

  } catch (error) {
    setPlansMessage(
      error.message || "Unable to load plan details."
    );
    setPlansMessageType("error");
  } finally {
    setPlansLoading(false);
  }

  setScreen("managePlans");
};

  // START A NEW PLAN
  const resetPlanForm = () => {
    setSelectedPlanId(null);
    setPlanTitle("");
    setPlanPrice("0");
    setPlanCurrency("GHS");
    setPlanStatus("pending");
    setBookingCode("");
    setPlanSelections([]);
    setReviewPlanType("Paid");
  };

  // LOAD REAL DATABASE STATISTICS
  const loadStatistics = async () => {
    try {
      const [
        totalResult,
        freeResult,
        paidResult,
        unlockResult,
      ] = await Promise.all([
        supabase.from("plans").select("id", {
          count: "exact",
          head: true,
        }),
        supabase.from("plans").select("id", {
          count: "exact",
          head: true,
        }).eq("plan_type", "free"),
        supabase.from("plans").select("id", {
          count: "exact",
          head: true,
        }).eq("plan_type", "paid"),
        supabase.from("plan_unlocks").select("id", {
          count: "exact",
          head: true,
        }),
      ]);

      const failed = [
        totalResult,
        freeResult,
        paidResult,
        unlockResult,
      ].find((result) => result.error);

      if (failed) throw failed.error;

      setStatistics({
        totalPlans: totalResult.count || 0,
        freePlans: freeResult.count || 0,
        paidPlans: paidResult.count || 0,
        totalUnlocks: unlockResult.count || 0,
      });
    } catch (error) {
      setPlansMessage(error.message || "Unable to load statistics.");
      setPlansMessageType("error");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        barStyle={darkMode ? "light-content" : "dark-content"}
        backgroundColor={theme.header}
      />



{/* HEADER */}
<View
  style={{
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#070B14",
    paddingHorizontal: 10,
    paddingVertical: 7,
    minHeight: 48,
    gap: 8,
  }}
>
  {/* LOGO */}
  <TouchableOpacity onPress={goHome}>
    <Text
      style={{
        ...styles.logo,
        fontSize: 19,
      }}
      numberOfLines={1}
    >
      LEGIT <Text style={styles.gold}>HUB</Text>
    </Text>
  </TouchableOpacity>

  {/* MENU BUTTON */}
  <TouchableOpacity
    onPress={() => setMenuOpen(!menuOpen)}
    style={{
      backgroundColor: "#070B14",
      borderWidth: 1,
      borderColor: "#E9B949",
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 9,
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    <Text style={{ fontSize: 23, color: "#E9B949", fontWeight: "900" }}>
      ☰
    </Text>
  </TouchableOpacity>

  {/* CUSTOMER NAMEPLATE */}
  {username ? (
    <View
      style={{
        flex: 1,
        borderWidth: 1,
        borderColor: "#E9B949",
        borderRadius: 8,
        paddingHorizontal: 7,
        paddingVertical: 7,
        minWidth: 0,
        justifyContent: "center",
      }}
    >
      <Text
        style={{
          color: "#E9B949",
          fontSize: 11,
          fontWeight: "900",
          textAlign: "center",
          flexWrap: "wrap",
        }}
      >
        {username.toUpperCase()}
      </Text>
    </View>
  ) : null}

  {/* NOTIFICATION BUTTON */}
  <TouchableOpacity
    onPress={() => {
      setScreen("notifications");
      loadNotifications();
    }}
    style={{ padding: 5 }}
  >
    <View>
      <Text style={{ fontSize: 19, color: "#E9B949" }}>
        🔔
      </Text>

      {unreadNotifications > 0 && (
        <View
          style={{
            position: "absolute",
            top: -5,
            right: -7,
            backgroundColor: "#FF3030",
            minWidth: 16,
            height: 16,
            borderRadius: 8,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 3,
          }}
        >
          <Text style={{ color: "#FFFFFF", fontSize: 9, fontWeight: "900" }}>
            {unreadNotifications}
          </Text>
        </View>
      )}
    </View>
  </TouchableOpacity>
</View>


{/* SIDE MENU */}
{menuOpen && (
 <ScrollView
  style={styles.menu}
  showsVerticalScrollIndicator={false}
>
    <Text style={styles.menuHeading}>LEGIT HUB MENU</Text>
{username !== "" && (
  <Text style={styles.menuUsername}>
    Welcome, {username}!
  </Text>
)}
    {menuItems.map((item) => (
      <TouchableOpacity
        key={item}
        style={styles.menuItem}
        onPress={() => handleMenu(item)}
      >
        <Text style={styles.menuLink}>{item}</Text>
        <Text style={styles.arrow}>›</Text>
      </TouchableOpacity>
     ))}

    {/* SCREENSHOT MODE */}
    <TouchableOpacity
      style={styles.menuItem}
      onPress={() => {
        setMenuOpen(false);
        setScreen("screenshotMode");
      }}
    >
      <Text style={styles.menuLink}>📸 Screenshot Mode</Text>
      <Text style={styles.arrow}>›</Text>
    </TouchableOpacity>

    <View style={styles.divider} />
    <TouchableOpacity
      style={styles.modeButton}
      onPress={() => setDarkMode(!darkMode)}
    >
      <Text style={styles.menuLink}>
        {darkMode ? "☀  White Mode" : "☾  Dark Mode"}
      </Text>
    </TouchableOpacity>

    <View style={styles.divider} />
        
<TouchableOpacity
  style={styles.menuItem}
  onPress={() => {
    setMenuOpen(false);
    enablePushNotifications();
  }}
>
  <Text style={styles.menuLink}>Enable Push Notifications 🔔</Text>
  <Text style={styles.arrow}>›</Text>
</TouchableOpacity>


    <TouchableOpacity
      style={styles.menuItem}
      onPress={() => {
        setMenuOpen(false);
        handleLogout();
      }}
    >
      <Text style={styles.menuLink}>Logout</Text>
      <Text style={styles.arrow}>›</Text>
    </TouchableOpacity>
  </ScrollView>
)}

{/* NOTIFICATIONS */}
{screen === "notifications" && (
  <ScrollView contentContainerStyle={{ padding: 20 }}>
    <TouchableOpacity onPress={goHome}>
      <Text style={{ color: "#E9B949", fontSize: 16, marginBottom: 20 }}>
        ← Back to Home
      </Text>
    </TouchableOpacity>

    <Text style={{
      color: "#FFFFFF",
      fontSize: 23,
      fontWeight: "900",
      marginBottom: 20,
    }}>
      NOTIFICATIONS 🔔
    </Text>

    {notificationsLoading ? (
      <Text style={{ color: "#B7C9BA", textAlign: "center" }}>
        Loading notifications...
      </Text>
    ) : notifications.length === 0 ? (
      <View style={{
        backgroundColor: "#14251A",
        borderRadius: 12,
        padding: 20,
        borderWidth: 1,
        borderColor: "#245235",
      }}>
        <Text style={{ color: "#B7C9BA", textAlign: "center" }}>
          No notifications yet. Updates from LEGIT HUB will appear here.
        </Text>
      </View>
    ) : (
      notifications.map((item) => (
        <View
          key={item.id}
          style={{
            backgroundColor: "#14251A",
            borderRadius: 12,
            padding: 16,
            borderWidth: 1,
            borderColor: "#245235",
            marginBottom: 12,
          }}
        >
          <Text style={{
            color: "#E9B949",
            fontSize: 17,
            fontWeight: "900",
            marginBottom: 8,
          }}>
            {item.title}
          </Text>

          <Text style={{ color: "#FFFFFF", fontSize: 15, lineHeight: 22 }}>
            {item.message}
          </Text>

          <Text style={{
            color: "#8FA99A",
            fontSize: 11,
            marginTop: 10,
          }}>
            {new Date(item.created_at).toLocaleString()}
          </Text>
        </View>
      ))
    )}
  </ScrollView>
)}

      {/* HOME */}
      {screen === "home" && (
      <Animated.ScrollView
  style={[
    styles.homeScroll,
    {
      opacity: homeFade,
      transform: [
        {
          translateY: homeFade.interpolate({
            inputRange: [0, 1],
            outputRange: [12, 0],
          }),
        },
      ],
    },
  ]}
contentContainerStyle={styles.homeContainer}
showsVerticalScrollIndicator={false}
onScroll={(event) => {
  homeScrollPosition.current = event.nativeEvent.contentOffset.y;
}}
scrollEventThrottle={16}
onTouchStart={(event) => {
  pullStartY.current = event.nativeEvent.touches[0]?.pageY || 0;
}}
onTouchMove={(event) => {
  const currentY = event.nativeEvent.touches[0]?.pageY || 0;
  const distance = currentY - pullStartY.current;

  if (homeScrollPosition.current <= 0 && distance > 0) {
    setPullDistance(Math.min(distance * 0.5, 90));
  }
}}
onTouchEnd={() => {
  pullStartY.current = 0;

  if (pullDistance >= 65 && !refreshing) {
    setPullDistance(0);
    handleHomeRefresh();
  } else {
    setPullDistance(0);
  }
}}
>
    <View
  style={{
    height: pullDistance > 0 || refreshing ? 65 : 0,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  }}
>
  <Text
    style={{
      color: "#D5A928",
      fontSize: 18,
      fontWeight: "900",
      letterSpacing: 3,
    }}
  >
    {refreshing ? "LEGIT • REFRESHING" : "LEGIT"}
  </Text>
</View>    
{/* SHORT LEGIT HUB CARD */}
<Animated.View
  style={{
    backgroundColor: "#000000",
    borderWidth: 1,
    borderColor: "#D5A928",
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 15,
    marginBottom: 15,
    alignItems: "center",
    justifyContent: "center",
    opacity: logoGlow.interpolate({
      inputRange: [0, 1],
      outputRange: [0.9, 1],
    }),
    transform: [{
      scale: logoGlow.interpolate({
        inputRange: [0, 1],
        outputRange: [1, 1.015],
      }),
    }],
  }}
>
  <Text
    style={{
      fontSize: 25,
      fontWeight: "900",
      textAlign: "center",
      letterSpacing: 2,
    }}
  >
    <Text style={{ color: "#FFFFFF" }}>LEGIT </Text>
    <Text style={{ color: "#D5A928" }}>HUB</Text>
  </Text>
</Animated.View>
{/* PLAN SECTION */}
<View style={styles.homeDateSection}>
  <Text style={styles.homeSectionHeading}>
    EXPLORE MATCH PLANS
  </Text>
  <Text style={{ color: "#AAB4C8", marginTop: 6 }}>
    Browse all currently published plans.
  </Text>
</View>

{publicPlanMessage !== "" && (
  <View style={styles.homeEmptyPlan}>
    <Text style={{ color: "#FF7777" }}>
      {publicPlanMessage}
    </Text>
  </View>
)}

{publicPlanLoading && (
  <View style={styles.homeEmptyPlan}>
    <Text style={{ color: "#FFFFFF" }}>
      Loading available plans...
    </Text>
  </View>
)}

{!publicPlanLoading && publicPlans.length === 0 && (
  <View style={styles.homeEmptyPlan}>
    <Text style={styles.homeEmptyTitle}>
      NO PLANS AVAILABLE
    </Text>
    <Text style={styles.homeEmptyDescription}>
      Published plans will appear here.
    </Text>
  </View>
)}


{publicPlans.map((plan) => {
  const details = publicPlanDetailsById[plan.id];
  const selections = details?.selections || [];
  const isFree = plan.plan_type === "free";
  const bookingCode = details?.booking_code;

  const planColour = plan.plan_color || "#1FD655";

const textColour = "#FFFFFF";

  return (
    <View
      key={plan.id}
      style={{
        backgroundColor: "#0B1830",
borderWidth: 2,
borderColor: "#D5A928",
        borderRadius: 18,
        marginBottom: 22,
        width: "100%",
        alignSelf: "stretch",
        overflow: "hidden",
      }}
    >
 {/* COLOURED PLAN HEADER */}
<View
  style={{
    backgroundColor: planColour,
    position: "relative",
    overflow: "hidden",
    paddingVertical: 15,
    paddingHorizontal: 12,
    alignItems: "center",
    borderBottomWidth: 3,
    borderBottomColor: "#D5A928",
  }}
>
  <Animated.View
    pointerEvents="none"
    style={{
      position: "absolute",
      top: -20,
      bottom: -20,
      width: 65,
      backgroundColor: "rgba(255,255,255,0.35)",
      opacity: 0.7,
      transform: [
        {
          translateX: planShine.interpolate({
            inputRange: [0, 1],
            outputRange: [-100, 420],
          }),
        },
        { rotate: "20deg" },
      ],
    }}
  />

  <Text
    style={{
      color: textColour,
      fontSize: 19,
      fontWeight: "900",
      textAlign: "center",
      letterSpacing: 1.5,
    }}
  >
    {plan.title}
  </Text>
</View>
      {/* PLAN TYPE AND PRICE */}
      <View
        style={{
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: 5,
        }}
      >
        <Text
          style={{
            color: planColour,
            fontSize: 13,
            fontWeight: "900",
          }}
        >
          {isFree
            ? "FREE PLAN"
            : `PAID PLAN · GH₵${Number(plan.price).toFixed(2)}`}
        </Text>
      </View>


{/* MATCHES */}
{selections.map((selection, index) => {
  const hasScore =
    selection.home_score !== null &&
    selection.home_score !== undefined &&
    selection.away_score !== null &&
    selection.away_score !== undefined;

  const matchStatus = String(
    selection.match_status || "SCHEDULED"
  ).toUpperCase();

const elapsedMinute = selection.elapsed_minute;
const injuryTime = selection.injury_time;

const statusLabel =
  matchStatus === "LIVE" &&
  elapsedMinute !== null &&
  elapsedMinute !== undefined
    ? `LIVE ${elapsedMinute}${injuryTime ? ` + ${injuryTime}` : ""}′`
    : matchStatus === "HALF-TIME"
    ? "HALF-TIME (HT)"
    : matchStatus === "FULL-TIME"
    ? "FULL-TIME (FT)"
    : matchStatus;

  const statusColor =
  matchStatus === "LIVE"
    ? "#EF4444"
    : matchStatus === "FULL-TIME"
    ? "#48CAE4"
    : matchStatus === "HALF-TIME"
    ? "#FACC15"
    : "#B8CBE3";

  return (
    <View
      key={selection.id || index}
      style={{
        paddingHorizontal: 13,
        paddingVertical: 14,
        borderBottomWidth:
          index === selections.length - 1 ? 0 : 1,
        borderBottomColor: "#29466B",
      }}
    >
      {/* MATCH STATUS */}
      <Text
        style={{
          color: statusColor,
          fontSize: 12,
          fontWeight: "900",
          textAlign: "center",
          marginBottom: 9,
        }}
      >
        {statusLabel}
      </Text>

      {/* TEAMS AND SCORE */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {/* HOME TEAM */}
        <View
          style={{
            flex: 1,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
          }}
        >
          {selection.home_team_crest ? (
            <Image
              source={{ uri: selection.home_team_crest }}
              style={{ width: 25, height: 25 }}
              resizeMode="contain"
            />
          ) : null}

          <Text
            style={{
              color: "#FFFFFF",
              fontSize: 13,
              fontWeight: "800",
              textAlign: "center",
              flexShrink: 1,
            }}
          >
            {selection.home_team}
          </Text>
        </View>

        {/* SCORE */}
        <Text
          style={{
            color: "#FFFFFF",
            fontSize: 20,
            fontWeight: "900",
            marginHorizontal: 10,
          }}
        >
          {hasScore
            ? `${selection.home_score} : ${selection.away_score}`
            : "VS"}
        </Text>

        {/* AWAY TEAM */}
        <View
          style={{
            flex: 1,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
          }}
        >
          {selection.away_team_crest ? (
            <Image
              source={{ uri: selection.away_team_crest }}
              style={{ width: 25, height: 25 }}
              resizeMode="contain"
            />
          ) : null}

          <Text
            style={{
              color: "#FFFFFF",
              fontSize: 13,
              fontWeight: "800",
              textAlign: "center",
              flexShrink: 1,
            }}
          >
            {selection.away_team}
          </Text>
        </View>
      </View>
{/* PREDICTION AND RESULT */}
{(isFree || matchStatus === "FULL-TIME") ? (
  <View
    style={{
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      marginTop: 13,
      gap: 8,
    }}
  >
    <Text
      style={{
        color: "#B8CBE3",
        fontSize: 14,
        fontWeight: "700",
        textAlign: "center",
      }}
    >
      {selection.prediction}
    </Text>

  {String(selection.settlement_status || "").toLowerCase() === "won" ? (
  <View style={{
    width: 25,
    height: 25,
    borderRadius: 50,
    backgroundColor: "#16A34A",
    alignItems: "center",
    justifyContent: "center",
  }}>
    <Text style={{ color: "#FFFFFF", fontSize: 17, fontWeight: "900" }}>✓</Text>
  </View>
) : String(selection.settlement_status || "").toLowerCase() === "lost" ? (
  <View style={{
    width: 25,
    height: 25,
    borderRadius: 50,
    backgroundColor: "#DC2626",
    alignItems: "center",
    justifyContent: "center",
  }}>
    <Text style={{ color: "#FFFFFF", fontSize: 17, fontWeight: "900" }}>✕</Text>
  </View>
) : String(selection.settlement_status || "").toLowerCase() === "void" ? (
  <Text style={{ color: "#94A3B8", fontSize: 13, fontWeight: "900" }}>VOID</Text>
) : null}
  </View>
) : null}
    </View>
  );
})}

{/* PLAN SUBSCRIBER COUNT */}
<View
  style={{
    alignItems: "center",
    marginTop: 10,
    marginBottom: 0,
  }}
>
  <Text
    style={{
      color: "#48CAE4",
      fontSize: 13,
      fontWeight: "900",
    }}
  >
    👥 {isFree
      ? planSubscriberCounts[plan.id]?.free || 0
      : planSubscriberCounts[plan.id]?.paid || 0
    } SUBSCRIBERS
  </Text>
</View>
      {/* BOOKING CODE BUTTON */}
      {isFree || details?.locked === false ? (
        <TouchableOpacity
         onPress={() =>
  copyPlanBookingCode(bookingCode, plan.id, isFree)
}
          disabled={!bookingCode}
          style={{
          backgroundColor: planColour,
            paddingVertical: 18,
            paddingHorizontal: 12,
            borderRadius: 12,
borderWidth: 2,
borderColor: "#D5A928",
alignItems: "center",
            justifyContent: "center",
            marginHorizontal: 12,
            marginTop: 14,
            marginBottom: 12,
            minHeight: 68,
            opacity: bookingCode ? 1 : 0.6,
          }}
        >
          <Text
            style={{
              color: "#FFFFFF",
              fontWeight: "900",
              fontSize: 16,
              textAlign: "center",
            }}
          >
            {copiedBookingCodePlanId === plan.id
              ? "✓ BOOKING CODE COPIED!"
              : "TAP TO COPY BOOKING CODE"}
          </Text>

       {!isFree && copiedBookingCodePlanId !== plan.id ? (
  <Text
    style={{
      color: "#172033",
      fontWeight: "800",
      fontSize: 13,
      marginTop: 5,
    }}
  >
    {bookingCode || ""}
  </Text>
) : null}
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          onPress={() => startPaystackPayment(plan)}
          disabled={paymentLoading}
          style={{
            backgroundColor: planColour,
            paddingVertical: 18,
            paddingHorizontal: 12,
            borderRadius: 12,
            borderWidth: 2,
borderColor: "#D5A928",
            alignItems: "center",
            justifyContent: "center",
            marginHorizontal: 12,
            marginTop: 14,
            marginBottom: 12,
            minHeight: 68,
            opacity: paymentLoading ? 0.6 : 1,
          }}
        >
          <Text
            style={{
              color: "#FFFFFF",
              fontWeight: "900",
              fontSize: 16,
              textAlign: "center",
            }}
          >
            {paymentLoading
              ? "PLEASE WAIT..."
              : "TAP HERE TO SUBSCRIBE"}
          </Text>

          <Text
            style={{
              color: "#06304A",
              fontWeight: "900",
              fontSize: 14,
              marginTop: 5,
            }}
          >
            GH₵{Number(plan.price || 0).toFixed(2)}
          </Text>
        </TouchableOpacity>
      )}

      {/* COLOURED BOTTOM EDGE */}
      <View
        style={{
          height: 6,
          backgroundColor: planColour,
        }}
      />
    </View>
  );
})}

{/* CUSTOMER TESTIMONIALS */}
<View
  style={{
    backgroundColor: "#000000",
    borderWidth: 1,
    borderColor: "#D5A928",
    borderRadius: 16,
    padding: 18,
    marginTop: 12,
    marginBottom: 25,
  }}
>
  <Text style={{
    color: "#D5A928",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 2,
    textAlign: "center",
  }}>
    CUSTOMER TESTIMONIALS
  </Text>

  <Text style={{
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "900",
    textAlign: "center",
    marginTop: 8,
  }}>
    WHAT OUR CUSTOMERS SAY
  </Text>

  <Text style={{
    color: "#DCEBFF",
    fontSize: 12,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 20,
  }}>
    Real experiences from the LEGIT HUB community.
  </Text>

  {testimonialsLoading ? (
    <Text style={{ color: "#FFFFFF", textAlign: "center" }}>
      Loading customer reviews...
    </Text>
  ) : testimonials.length === 0 ? (
    <Text style={{
      color: "#B7C9BA",
      textAlign: "center",
      fontSize: 12,
      padding: 15,
    }}>
      Customer reviews will appear here once approved.
    </Text>
 ) : (
 <View style={{ overflow: "hidden" }}>
 <Animated.View
  style={{
    flexDirection: "row",
    width: "200%",
    transform: [{ translateX: testimonialSlide }],
  }}
>
  {testimonials.slice(testimonialIndex, testimonialIndex + 2).map((testimonial, index) => (
      <View
        key={testimonial.id}
        style={{
          backgroundColor: "#071A33",
          borderWidth: 1,
          borderColor: "#E9B949",
          borderRadius: 12,
          padding: 16,
          width: "50%",
          marginBottom: 12,
        }}
      >
        <Text style={{
          color: "#E9B949",
          fontSize: 19,
        }}>
          {"★".repeat(testimonial.rating)}
          {"☆".repeat(5 - testimonial.rating)}
        </Text>

        <Text style={{
          color: "#FFFFFF",
          fontSize: 13,
          lineHeight: 21,
          marginTop: 10,
        }}>
          {testimonial.review_text}
        </Text>

        <Text style={{
          color: "#48CAE4",
          fontSize: 12,
          fontWeight: "900",
          marginTop: 12,
        }}>
        {testimonial.customer_name}
        </Text>
      </View>
      ))}
 </Animated.View>
 </View>
  )}

  <Text style={{
    color: "#DCE3EA",
    fontSize: 10,
    textAlign: "center",
    marginTop: 5,
  }}>
    Genuine customer feedback from LEGIT HUB.
  </Text>
      <TouchableOpacity
  style={[styles.primaryButton, { marginTop: 18 }]}
  onPress={() => setScreen("writeTestimonial")}
>
  <Text style={[styles.primaryButtonText, { color: "#D5A928" }]}>
  ✍️ WRITE A TESTIMONIAL
</Text>
</TouchableOpacity>
</View>

{/* LEGIT HUB COMMUNITY SECTION */}
<View
  style={{
    backgroundColor: "#000000",
    borderWidth: 1,
    borderColor: "#D5A928",
    borderRadius: 16,
    padding: 20,
    marginTop: 12,
    marginBottom: 25,
    alignItems: "center",
  }}
>
{/* FOOTBALL PITCH */}
<View
  style={{
    width: "100%",
    height: 155,
    backgroundColor: "#111111",
    borderWidth: 2,
    borderColor: "#FFFFFF",
    borderRadius: 8,
    marginBottom: 18,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  }}
>
  {/* PITCH STRIPES */}
  <View style={{ position: "absolute", left: "16%", width: "14%", height: "100%", backgroundColor: "#219B38" }} />
  <View style={{ position: "absolute", left: "44%", width: "12%", height: "100%", backgroundColor: "#219B38" }} />
  <View style={{ position: "absolute", left: "72%", width: "14%", height: "100%", backgroundColor: "#219B38" }} />

  {/* OUTER FIELD LINE */}
  <View style={{
    position: "absolute",
    width: "94%",
    height: "86%",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  }} />

  {/* HALF WAY LINE */}
  <View style={{
    position: "absolute",
    height: "86%",
    width: 2,
    backgroundColor: "#FFFFFF",
  }} />

  {/* CENTRE CIRCLE */}
  <View style={{
    position: "absolute",
    width: 65,
    height: 65,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: "#FFFFFF",
  }} />

  {/* LEFT PENALTY BOX */}
  <View style={{
    position: "absolute",
    left: "3%",
    width: "15%",
    height: "48%",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  }} />

  {/* RIGHT PENALTY BOX */}
  <View style={{
    position: "absolute",
    right: "3%",
    width: "15%",
    height: "48%",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  }} />

  {/* STADIUM LIGHTS */}
  <Text style={{
    position: "absolute",
    top: 5,
    left: 8,
    fontSize: 17,
  }}>💡</Text>
  <Text style={{
    position: "absolute",
    top: 5,
    right: 8,
    fontSize: 17,
  }}>💡</Text>
</View>

  <Text
    style={{
      color: "#4ADE80",
      fontSize: 23,
      fontWeight: "900",
      textAlign: "center",
    }}
  >
    WELCOME TO THE HUB
  </Text>

  <Text
    style={{
      color: "#FFFFFF",
      fontSize: 17,
      fontWeight: "900",
      textAlign: "center",
      marginTop: 15,
    }}
  >
    MORE THAN JUST PREDICTIONS.
  </Text>

  <Text
    style={{
      color: "#B7C9BA",
      fontSize: 13,
      textAlign: "center",
      lineHeight: 21,
      marginTop: 10,
      marginBottom: 20,
    }}
  >
    Join our football community and stay
    connected with LEGIT HUB. Get updates,
    support and more football action.
  </Text>

  <TouchableOpacity
  onPress={() =>
  Linking.openURL("https://t.me/+zOJelBLrMMkyYTRk")
}
    style={{
      backgroundColor: "#166534",
      paddingVertical: 15,
      paddingHorizontal: 20,
      borderRadius: 10,
      width: "100%",
      alignItems: "center",
    }}
  >
    <Text
      style={{
        color: "#FFFFFF",
        fontWeight: "900",
        fontSize: 14,
      }}
    >
      JOIN OUR TELEGRAM COMMUNITY
    </Text>
  </TouchableOpacity>

<Text
  style={{
    color: "#48CAE4",
    fontSize: 12,
    fontWeight: "bold",
    marginTop: 12,
  }}
>
  LEGIT ODDS HUB
</Text>
  <View
    style={{
      height: 1,
      backgroundColor: "#245235",
      width: "100%",
      marginTop: 20,
      marginBottom: 12,
    }}
  />

  <Text
    style={{
      color: "#B7C9BA",
      fontSize: 11,
      textAlign: "center",
    }}
  >
    LEGIT HUB © 2026
  </Text>

  <Text
    style={{
      color: "#B7C9BA",
      fontSize: 10,
      textAlign: "center",
      marginTop: 5,
    }}
  >
    18+ | PLAY RESPONSIBLY
  </Text>
</View>
</Animated.ScrollView>
)}

{/* SCREENSHOT MODE */}
{screen === "screenshotMode" && (
  <ScrollView
    style={{ flex: 1, backgroundColor: "#070B14" }}
    contentContainerStyle={{ padding: 15 }}
    showsVerticalScrollIndicator={false}
  >
    {/* EXIT BUTTON */}
    <TouchableOpacity
      onPress={goHome}
      style={{
        alignSelf: "flex-start",
        backgroundColor: "#17243A",
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 8,
        marginBottom: 15,
      }}
    >
      <Text style={{ color: "#FFFFFF", fontWeight: "900" }}>
        ← EXIT SCREENSHOT MODE
      </Text>
    </TouchableOpacity>

    {/* BRANDING */}
    <View
      style={{
        backgroundColor: "#023E8A",
        borderWidth: 1,
        borderColor: "#48CAE4",
        borderRadius: 12,
        padding: 18,
        alignItems: "center",
        marginBottom: 20,
      }}
    >
      <Text style={{
        color: "#FFFFFF",
        fontSize: 27,
        fontWeight: "900",
        letterSpacing: 2,
      }}>
        LEGIT <Text style={{ color: "#48CAE4" }}>HUB</Text>
      </Text>

      <Text style={{
        color: "#FFFFFF",
        fontSize: 11,
        fontWeight: "900",
        marginTop: 7,
        letterSpacing: 2,
      }}>
        PREDICT SMART. PLAY RESPONSIBLY.
      </Text>
    </View>

    <Text style={{
      color: "#E9B949",
      fontSize: 17,
      fontWeight: "900",
      textAlign: "center",
      marginBottom: 18,
    }}>
      PUBLISHED MATCH PLANS
    </Text>

    {publicPlanLoading ? (
      <Text style={{ color: "#FFFFFF", textAlign: "center" }}>
        Loading plans...
      </Text>
    ) : publicPlans.length === 0 ? (
      <Text style={{ color: "#FFFFFF", textAlign: "center" }}>
        No published plans available.
      </Text>
    ) : (
      publicPlans.map((plan) => {
 const isFree = plan.plan_type === "free";

// Load public match information for both FREE and PAID plans.
const selections = screenshotPlanMatchesById[plan.id] || [];

// Keep each plan's existing colour.
const planColour = plan.plan_color || "#1FD655";
        return (
          <View
            key={plan.id}
            style={{
              backgroundColor: "#0B1830",
              borderWidth: 2,
              borderColor: "#D5A928",
              borderRadius: 16,
              marginBottom: 20,
              overflow: "hidden",
            }}
          >
            {/* PLAN TITLE */}
            <View
              style={{
                backgroundColor: planColour,
                padding: 15,
                alignItems: "center",
                borderBottomWidth: 3,
                borderBottomColor: "#D5A928",
              }}
            >
              <Text style={{
                color: "#FFFFFF",
                fontSize: 19,
                fontWeight: "900",
                textAlign: "center",
              }}>
                {plan.title}
              </Text>
            </View>

            {/* PLAN TYPE */}
            <View style={{ padding: 14 }}>
              <Text style={{
                color: planColour,
                fontWeight: "900",
                fontSize: 13,
              }}>
                {isFree
                  ? "FREE PLAN"
                  : `PAID PLAN · GH₵${Number(plan.price || 0).toFixed(2)}`}
              </Text>
            </View>

      
{/* PREDICTIONS */}
{selections.length > 0 ? (
  selections.map((selection, index) => {
    const hasScore =
      selection.home_score !== null &&
      selection.home_score !== undefined &&
      selection.away_score !== null &&
      selection.away_score !== undefined;

    const matchStatus = String(
      selection.match_status || "SCHEDULED"
    ).toUpperCase();

    const settlement = String(
      selection.settlement_status || ""
    ).toLowerCase();

    return (
      <View
        key={selection.id || index}
        style={{
          padding: 13,
          borderBottomWidth:
            index === selections.length - 1 ? 0 : 1,
          borderBottomColor: "#29466B",
        }}
      >
        <Text style={{
          color:
  matchStatus === "LIVE"
    ? "#EF4444"
    : matchStatus === "FULL-TIME"
    ? "#48CAE4"
    : "#B8CBE3",
          fontSize: 11,
          fontWeight: "900",
          textAlign: "center",
          marginBottom: 8,
        }}>
          {matchStatus}
        </Text>

        <View style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}>
          <View style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
          }}>
            {selection.home_team_crest ? (
              <Image
                source={{ uri: selection.home_team_crest }}
                style={{ width: 25, height: 25, marginBottom: 4 }}
                resizeMode="contain"
              />
            ) : null}

            <Text style={{
              color: "#FFFFFF",
              fontSize: 12,
              fontWeight: "800",
              textAlign: "center",
            }}>
              {selection.home_team}
            </Text>
          </View>

          <Text style={{
            color: "#FFFFFF",
            fontSize: 18,
            fontWeight: "900",
            marginHorizontal: 8,
          }}>
            {hasScore
              ? `${selection.home_score} : ${selection.away_score}`
              : "VS"}
          </Text>

          <View style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
          }}>
            {selection.away_team_crest ? (
              <Image
                source={{ uri: selection.away_team_crest }}
                style={{ width: 25, height: 25, marginBottom: 4 }}
                resizeMode="contain"
              />
            ) : null}

            <Text style={{
              color: "#FFFFFF",
              fontSize: 12,
              fontWeight: "800",
              textAlign: "center",
            }}>
              {selection.away_team}
            </Text>
          </View>
        </View>

        {/* FREE PLAN PREDICTIONS ONLY */}
        {isFree ? (
          <>
            <Text style={{
              color: "#B8CBE3",
              fontSize: 13,
              fontWeight: "800",
              textAlign: "center",
              marginTop: 10,
            }}>
              {selection.prediction}
            </Text>

          {settlement === "won" ? (
  <View style={{
    width: 25,
    height: 25,
    borderRadius: 50,
    backgroundColor: "#16A34A",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginTop: 5,
  }}>
    <Text style={{
      color: "#FFFFFF",
      fontSize: 17,
      fontWeight: "900",
    }}>
      ✓
    </Text>
  </View>
) : settlement === "lost" ? (
  <View style={{
    width: 25,
    height: 25,
    borderRadius: 50,
    backgroundColor: "#DC2626",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginTop: 5,
  }}>
    <Text style={{
      color: "#FFFFFF",
      fontSize: 17,
      fontWeight: "900",
    }}>
      ✕
    </Text>
  </View>
) : settlement === "void" ? (
  <Text style={{
    color: "#94A3B8",
    fontSize: 15,
    fontWeight: "900",
    textAlign: "center",
    marginTop: 5,
  }}>
    VOID
  </Text>
) : null}
          </>
        ) : null}
      </View>
    );
  })
) : (
  <Text style={{
    color: "#B8CBE3",
    textAlign: "center",
    padding: 15,
  }}>
    No matches available yet.
  </Text>
)}

            {/* BOTTOM EDGE */}
            <View style={{
              height: 6,
              backgroundColor: planColour,
            }} />
          </View>
        );
      })
    )}

    <Text style={{
      color: "#B8CBE3",
      fontSize: 11,
      textAlign: "center",
      marginTop: 5,
      marginBottom: 20,
    }}>
      LEGIT HUB © 2026 · 18+ PLAY RESPONSIBLY
    </Text>
  </ScrollView>
)}
      {/* SIGN UP */}
      {screen === "signUp" && (
        <ScrollView
          contentContainerStyle={styles.authContainer}
          keyboardShouldPersistTaps="handled"
        >
          <TouchableOpacity style={styles.backButton} onPress={goHome}>
            <Text style={styles.backText}>← Back to LEGIT HUB</Text>
          </TouchableOpacity>

          <View style={styles.authCard}>
            <View style={styles.authIcon}>
              <Text style={styles.authIconText}>✦</Text>
            </View>

            <Text style={styles.authTitle}>CREATE ACCOUNT</Text>
            <Text style={styles.authSubtitle}>
              Join LEGIT HUB and get ready to explore available plans.
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>FULL NAME</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your full name"
                placeholderTextColor={theme.muted}
                value={fullName}
                onChangeText={setFullName}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>EMAIL ADDRESS</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your email address"
                placeholderTextColor={theme.muted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>PASSWORD</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Create a password"
                  placeholderTextColor={theme.muted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <Text style={styles.showPassword}>
                    {showPassword ? "HIDE" : "SHOW"}
                  </Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.inputHelp}>
                Use at least 8 characters.
              </Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>CONFIRM PASSWORD</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Enter your password again"
                  placeholderTextColor={theme.muted}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  onPress={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                >
                  <Text style={styles.showPassword}>
                    {showConfirmPassword ? "HIDE" : "SHOW"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {authMessage !== "" && (
              <View
                style={[
                  styles.authMessageBox,
                  authMessageType === "success"
                    ? styles.successMessageBox
                    : styles.errorMessageBox,
                ]}
              >
                <Text
                  style={[
                    styles.authMessageText,
                    authMessageType === "success"
                      ? styles.successMessageText
                      : styles.errorMessageText,
                  ]}
                >
                  {authMessage}
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={styles.authPrimaryButton}
              onPress={handleSignUp}
            >
              <Text style={styles.authPrimaryButtonText}>
                CREATE ACCOUNT
              </Text>
            </TouchableOpacity>

            <Text style={styles.authSwitchText}>
              Already have an account?
            </Text>

            <TouchableOpacity
              style={styles.authSecondaryButton}
              onPress={() => openAuthScreen("login")}
            >
              <Text style={styles.authSecondaryButtonText}>LOGIN</Text>
            </TouchableOpacity>

            <View style={styles.noticeBox}>
              <Text style={styles.notice}>
                Account registration will become active after secure
                authentication is connected.
              </Text>
            </View>
          </View>
        </ScrollView>
      )}

      {/* LOGIN */}
      {screen === "login" && (
        <ScrollView
          contentContainerStyle={styles.authContainer}
          keyboardShouldPersistTaps="handled"
        >
          <TouchableOpacity style={styles.backButton} onPress={goHome}>
            <Text style={styles.backText}>← Back to LEGIT HUB</Text>
          </TouchableOpacity>

          <View style={styles.authCard}>
            <View style={styles.authIcon}>
              <Text style={styles.authIconText}>↪</Text>
            </View>

            <Text style={styles.authTitle}>WELCOME BACK</Text>
            <Text style={styles.authSubtitle}>
              Login to your LEGIT HUB account.
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>EMAIL ADDRESS</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your email address"
                placeholderTextColor={theme.muted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>PASSWORD</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Enter your password"
                  placeholderTextColor={theme.muted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <Text style={styles.showPassword}>
                    {showPassword ? "HIDE" : "SHOW"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={styles.forgotPasswordButton}
              onPress={() =>
                showAuthMessage(
                  "Password recovery will be available after authentication is connected.",
                  "info"
                )
              }
            >
              <Text style={styles.forgotPasswordText}>
                Forgot Password?
              </Text>
            </TouchableOpacity>

            {authMessage !== "" && (
              <View
                style={[
                  styles.authMessageBox,
                  authMessageType === "success"
                    ? styles.successMessageBox
                    : styles.errorMessageBox,
                ]}
              >
                <Text style={styles.authMessageText}>{authMessage}</Text>
              </View>
            )}

            <TouchableOpacity
              style={styles.authPrimaryButton}
              onPress={handleLogin}
            >
              <Text style={styles.authPrimaryButtonText}>LOGIN</Text>
            </TouchableOpacity>

            <Text style={styles.authSwitchText}>
              Don't have an account yet?
            </Text>

            <TouchableOpacity
              style={styles.authSecondaryButton}
              onPress={() => openAuthScreen("signUp")}
            >
              <Text style={styles.authSecondaryButtonText}>
                CREATE ACCOUNT
              </Text>
            </TouchableOpacity>

            <View style={styles.noticeBox}>
              <Text style={styles.notice}>
                Secure login will be activated when the authentication
                system is connected.
              </Text>
            </View>
          </View>
        </ScrollView>
      )}

      {/* ADMIN LOGIN */}
      {screen === "adminLogin" && (
        <ScrollView
          contentContainerStyle={styles.loginContainer}
          keyboardShouldPersistTaps="handled"
        >
          <TouchableOpacity style={styles.backButton} onPress={goHome}>
            <Text style={styles.backText}>← Back to LEGIT HUB</Text>
          </TouchableOpacity>

          <View style={styles.loginCard}>
            <View style={styles.adminIcon}>
              <Text style={styles.adminIconText}>♛</Text>
            </View>

            <Text style={styles.adminTitle}>ADMIN LOGIN</Text>
            <Text style={styles.adminSubtitle}>
              Authorized administration access
            </Text>

            {authMessage !== "" && (
  <Text style={{
    color: authMessageType === "success" ? "#00C853" : "#FF4444",
    textAlign: "center",
    marginBottom: 15,
    fontWeight: "bold",
  }}>
    {authMessage}
  </Text>
)}

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>EMAIL OR USERNAME</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter email or username"
                placeholderTextColor={theme.muted}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>PASSWORD</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Enter your password"
                  placeholderTextColor={theme.muted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <Text style={styles.showPassword}>
                    {showPassword ? "HIDE" : "SHOW"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

           <TouchableOpacity
  style={styles.loginButton}
  onPress={handleAdminLogin}
>
  <Text style={styles.loginButtonText}>ADMIN LOGIN</Text>
</TouchableOpacity>

            <Text style={styles.securityText}>
              Restricted area. Authorized access only.
            </Text>

          </View>
        </ScrollView>
      )}
{/* MANAGE CUSTOMER TESTIMONIALS */}
{screen === "manageTestimonials" && isAdmin && (
  <ScrollView contentContainerStyle={styles.sectionPage}>
    <TouchableOpacity
      style={styles.backButton}
      onPress={() => setScreen("adminDashboard")}
    >
      <Text style={styles.backText}>← Back to Admin Dashboard</Text>
    </TouchableOpacity>

    <Text style={{
      color: "#E9B949",
      fontSize: 20,
      fontWeight: "900",
      marginBottom: 18,
    }}>
      CUSTOMER TESTIMONIALS
    </Text>

    <TextInput
      placeholder="Customer name"
      placeholderTextColor="#8FA394"
      value={testimonialName}
      onChangeText={setTestimonialName}
      style={styles.input}
    />

    <TextInput
      placeholder="Customer review"
      placeholderTextColor="#8FA394"
      value={testimonialReview}
      onChangeText={setTestimonialReview}
      multiline
      style={[styles.input, { minHeight: 100, textAlignVertical: "top" }]}
    />

    <Text style={{ color: "#FFFFFF", marginBottom: 10 }}>
      Customer rating
    </Text>

    <View style={{ flexDirection: "row", marginBottom: 18 }}>
      {[1, 2, 3, 4, 5].map((rating) => (
        <TouchableOpacity
          key={rating}
          onPress={() => setTestimonialRating(String(rating))}
          style={{ padding: 7 }}
        >
          <Text style={{
            color: rating <= Number(testimonialRating) ? "#E9B949" : "#607565",
            fontSize: 25,
          }}>
            ★
          </Text>
        </TouchableOpacity>
      ))}
    </View>

    <TouchableOpacity
      style={styles.primaryButton}
      onPress={addTestimonial}
    >
      <Text style={styles.primaryButtonText}>ADD CUSTOMER REVIEW</Text>
    </TouchableOpacity>

    {!!testimonialMessage && (
      <Text style={{ color: "#E9B949", marginVertical: 12 }}>
        {testimonialMessage}
      </Text>
    )}

    <Text style={{
      color: "#FFFFFF",
      fontSize: 17,
      fontWeight: "900",
      marginTop: 25,
      marginBottom: 15,
    }}>
      ALL CUSTOMER REVIEWS
    </Text>

    {adminTestimonials.map((item) => (
      <View
        key={item.id}
        style={{
          backgroundColor: "#14251A",
          borderWidth: 1,
          borderColor: "#245235",
          borderRadius: 12,
          padding: 15,
          marginBottom: 12,
        }}
      >
        <Text style={{ color: "#E9B949", fontSize: 17 }}>
          {"★".repeat(item.rating)}
          {"☆".repeat(5 - item.rating)}
        </Text>

        <Text style={{
          color: "#FFFFFF",
          fontWeight: "900",
          marginTop: 8,
        }}>
          {item.customer_name}
        </Text>

        <Text style={{ color: "#B7C9BA", marginTop: 6 }}>
          {item.review_text}
        </Text>

        <Text style={{
          color: item.approved ? "#4ADE80" : "#E9B949",
          fontWeight: "900",
          marginTop: 10,
        }}>
          {item.approved ? "APPROVED" : "PENDING APPROVAL"}
        </Text>

        <View style={{ flexDirection: "row", marginTop: 12 }}>
          {!item.approved && (
            <TouchableOpacity
              onPress={() => approveTestimonial(item.id)}
              style={{
                backgroundColor: "#16A34A",
                padding: 10,
                borderRadius: 8,
                marginRight: 10,
              }}
            >
              <Text style={{ color: "#FFFFFF", fontWeight: "900" }}>
                APPROVE
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={() => deleteTestimonial(item.id)}
            style={{
              backgroundColor: "#991B1B",
              padding: 10,
              borderRadius: 8,
            }}
          >
            <Text style={{ color: "#FFFFFF", fontWeight: "900" }}>
              DELETE
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    ))}
  </ScrollView>
)}
      {/* ADMIN DASHBOARD */}
     {screen === "adminDashboard" && isAdmin && (
       <ScrollView
  style={{ flex: 1, backgroundColor: theme.background }}
  contentContainerStyle={styles.dashboardContainer}
>
          <View style={styles.dashboardTop}>
            <View>
              <Text style={styles.dashboardEyebrow}>
                LEGIT HUB CONTROL PANEL
              </Text>
              <Text style={styles.dashboardTitle}>ADMIN DASHBOARD</Text>
              <Text style={styles.dashboardSubtitle}>
                Manage your website from one place.
              </Text>
            </View>
            <View style={styles.dashboardCrown}>
              <Text style={styles.crownText}>♛</Text>
            </View>
          </View>

          <View style={styles.previewBanner}>
            <Text style={styles.previewBannerText}>
              DEVELOPMENT PREVIEW
            </Text>
            <Text style={styles.previewBannerSubtext}>
              Dashboard features are being built step by step.
            </Text>
          </View>

          <Text style={styles.sectionHeading}>MANAGEMENT SECTIONS</Text>

        {dashboardItems.map((item) => (
  <TouchableOpacity
    key={item.screen}
    style={styles.dashboardCard}
    onPress={() => {
      if (item.screen === "aiGenerator") {
        setSelectedPlanId(null);
        setPlanTitle("");
        setPlanPrice("0");
        setPlanCurrency("GHS");
        setPlanStatus("pending");
        setBookingCode("");
        setReviewSelections([]);
        setAiSelections([]);
      }
if (item.screen === "manageTestimonials") {
  loadAdminTestimonials();
}
      setScreen(item.screen);
    }}
  >
    <View style={styles.dashboardCardIcon}>
      <Text style={styles.dashboardIconText}>
        {item.icon}
      </Text>
    </View>

    <View style={styles.dashboardCardContent}>
      <Text style={styles.dashboardCardTitle}>
        {item.title}
      </Text>
      <Text style={styles.dashboardCardDescription}>
        {item.description}
      </Text>
    </View>

    <Text style={styles.dashboardArrow}>›</Text>
  </TouchableOpacity>
))}

          <View style={styles.automationCard}>
            <Text style={styles.automationTitle}>
              AUTOMATED MATCH MANAGEMENT
            </Text>
            <Text style={styles.automationText}>
              Live scores, match statuses and final results will be retrieved
              automatically through a football data API when we connect it.
            </Text>
            <Text style={styles.automationStatus}>
              API CONNECTION: NOT CONNECTED YET
            </Text>
          </View>

          <TouchableOpacity
            style={styles.backToLoginButton}
            onPress={() => setScreen("adminLogin")}
          >
            <Text style={styles.backToLoginText}>
              ← BACK TO ADMIN LOGIN
            </Text>
          </TouchableOpacity>
        </ScrollView>
      )}

{/* MANAGE NOTIFICATIONS */}
{screen === "manageNotifications" && (
  <ScrollView contentContainerStyle={{ padding: 20 }}>
    <TouchableOpacity onPress={goHome}>
      <Text style={{ color: "#E9B949", marginBottom: 20 }}>
        ← Back
      </Text>
    </TouchableOpacity>

    <Text style={{ color: "#FFFFFF", fontSize: 23, fontWeight: "900", marginBottom: 20 }}>
      SEND NOTIFICATIONS 🔔
    </Text>

    <TextInput
      placeholder="Notification title"
      placeholderTextColor="#8A9A8D"
      value={notificationTitle}
      onChangeText={setNotificationTitle}
      style={{ backgroundColor: "#101A2C", color: "#FFFFFF", padding: 14, borderRadius: 10, marginBottom: 12 }}
    />

    <TextInput
      placeholder="Write your announcement"
      placeholderTextColor="#8A9A8D"
      value={notificationMessage}
      onChangeText={setNotificationMessage}
      multiline
      style={{ backgroundColor: "#101A2C", color: "#FFFFFF", padding: 14, borderRadius: 10, minHeight: 110, marginBottom: 15, textAlignVertical: "top" }}
    />

    <TouchableOpacity
      onPress={sendNotification}
      style={{ backgroundColor: "#E9B949", padding: 15, borderRadius: 10, alignItems: "center" }}
    >
      <Text style={{ color: "#070B14", fontWeight: "900" }}>
        SEND TO CUSTOMERS
      </Text>
    </TouchableOpacity>
  </ScrollView>
)}

{/* FIXTURE & PREDICTION MANAGER */}
{screen === "aiGenerator" && (
  <ScrollView
    contentContainerStyle={styles.generatorContainer}
    keyboardShouldPersistTaps="handled"
  >
    <TouchableOpacity
      style={styles.backButton}
      onPress={() => setScreen("adminDashboard")}
    >
      <Text style={styles.backText}>← Back to Dashboard</Text>
    </TouchableOpacity>

    <Text style={styles.reviewEyebrow}>LEGIT HUB ADMIN</Text>

    <Text style={styles.reviewTitle}>
      FIXTURE & PREDICTION MANAGER
    </Text>

    <Text style={styles.reviewSubtitle}>
      Select real football fixtures, enter your predictions
      and prepare plans for publishing.
    </Text>

    <View style={styles.aiConnectionCard}>
      <Text style={styles.aiConnectionTitle}>
        API-FOOTBALL CONNECTION
      </Text>
      <Text style={styles.aiConnectionStatus}>
        NOT CONNECTED YET
      </Text>
      <Text style={styles.aiConnectionDescription}>
        Connect your API-Football account to retrieve
        upcoming fixtures automatically.
      </Text>
    </View>

    <View style={styles.aiSectionCard}>
      <Text style={styles.aiSectionHeading}>
        01. CHOOSE YOUR PLAN
      </Text>

      <Text style={styles.fieldLabel}>PLAN TYPE</Text>

      <View style={styles.planTypeRow}>
        {["Free", "Paid"].map((type) => (
          <TouchableOpacity
            key={type}
            style={[
              styles.planTypeButton,
              aiPlanType === type && styles.planTypeSelected,
            ]}
            onPress={() => setAiPlanType(type)}
          >
            <Text
              style={[
                styles.planTypeText,
                aiPlanType === type && styles.planTypeSelectedText,
              ]}
            >
              {type.toUpperCase()} PLAN
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.fieldLabel}>
        NUMBER OF MATCHES
      </Text>

      <TextInput
        style={styles.aiNumberInput}
        value={aiSelectionCount}
        onChangeText={setAiSelectionCount}
        keyboardType="number-pad"
        placeholder="Enter number of matches"
        placeholderTextColor={theme.muted}
      />
      
    </View>

    <View style={styles.aiSectionCard}>
      <Text style={styles.aiSectionHeading}>
        02. SELECT FOOTBALL FIXTURES
  </Text>

  <Text style={styles.aiBodyText}>
    Load fixtures or search for teams manually. Team badges will appear when available.
  </Text>

  <Text style={styles.fieldLabel}>MATCH DATE</Text>

  <View style={styles.planTypeRow}>
    {["Today", "Tomorrow", "Choose Date"].map((date) => (
      <TouchableOpacity
        key={date}
        style={[
          styles.planTypeButton,
          fixtureDateFilter === date && styles.planTypeSelected,
        ]}
        onPress={() => {
  setFixtureDateFilter(date);

  if (date === "Choose Date") {
    setCalendarVisible(true);
  } else {
    setCalendarVisible(false);
    setSelectedFixtureDate("");
  }
}}
      >
        <Text
          style={[
            styles.planTypeText,
            fixtureDateFilter === date && styles.planTypeSelectedText,
          ]}
        >
          {date.toUpperCase()}
        </Text>
      </TouchableOpacity>
    ))}
  </View>
      
{calendarVisible && (
  <View style={{
    backgroundColor: theme.input,
    padding: 14,
    borderRadius: 10,
    marginTop: 12,
  }}>
    <View style={{
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 15,
    }}>
      <TouchableOpacity
        onPress={() => setCalendarMonth(
          new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1)
        )}
      >
        <Text style={{ color: "#087CFF", fontSize: 24 }}>‹</Text>
      </TouchableOpacity>

      <Text style={{ color: theme.text, fontWeight: "900" }}>
        {calendarMonth.toLocaleString("en", {
          month: "long",
          year: "numeric",
        })}
      </Text>

      <TouchableOpacity
        onPress={() => setCalendarMonth(
          new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1)
        )}
      >
        <Text style={{ color: "#087CFF", fontSize: 24 }}>›</Text>
      </TouchableOpacity>
    </View>

    <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
      {["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map((day) => (
        <View key={day} style={{ width: "14.28%", alignItems: "center", paddingVertical: 8 }}>
          <Text style={{ color: theme.muted, fontSize: 10, fontWeight: "900" }}>
            {day}
          </Text>
        </View>
      ))}

      {Array.from({
        length: new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1).getDay(),
      }).map((_, index) => (
        <View key={`empty-${index}`} style={{ width: "14.28%", height: 40 }} />
      ))}

      {Array.from({
        length: new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate(),
      }).map((_, index) => {
        const day = index + 1;
        const dateString = [
          calendarMonth.getFullYear(),
          String(calendarMonth.getMonth() + 1).padStart(2, "0"),
          String(day).padStart(2, "0"),
        ].join("-");

        return (
          <TouchableOpacity
            key={day}
            onPress={() => {
              setSelectedFixtureDate(dateString);
              setCalendarVisible(false);
            }}
            style={{
              width: "14.28%",
              height: 40,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: selectedFixtureDate === dateString ? "#087CFF" : "transparent",
              borderRadius: 7,
            }}
          >
            <Text style={{
              color: selectedFixtureDate === dateString ? "#FFFFFF" : theme.text,
              fontWeight: "800",
            }}>
              {day}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  </View>
)}
  <View style={styles.aiConnectionCard}>
    <Text style={styles.fieldLabel}>LOAD MATCH FIXTURES</Text>
    <TouchableOpacity
      style={styles.aiGenerateButton}
      onPress={loadFootballFixtures}
      disabled={fixturesLoading}
    >
      <Text style={styles.aiGenerateButtonText}>
        {fixturesLoading ? "LOADING FIXTURES..." : "LOAD FOOTBALL FIXTURES"}
      </Text>
    </TouchableOpacity>
    <Text style={styles.aiEmptyText}>
      {fixturesMessage || "Load available fixtures for your selected date."}
    </Text>
  </View>

      {/* SAVE ANY TEAM */}
<View style={{
  marginTop: 15,
  padding: 12,
  backgroundColor: theme.input,
  borderRadius: 9,
}}>
  <Text style={styles.fieldLabel}>ADD ANY TEAM TO YOUR LIBRARY</Text>

  <TextInput
    style={styles.aiFieldInput}
    value={newTeamName}
    onChangeText={setNewTeamName}
    placeholder="Type any team name..."
    placeholderTextColor={theme.muted}
    autoCapitalize="words"
  />

  <TouchableOpacity
    style={styles.aiGenerateButton}
    onPress={saveTeam}
  >
    <Text style={styles.aiGenerateButtonText}>
      {editingTeamId ? "UPDATE SAVED TEAM" : "SAVE TEAM"}
    </Text>
  </TouchableOpacity>

  {editingTeamId && (
    <TouchableOpacity
      onPress={() => {
        setNewTeamName("");
        setEditingTeamId(null);
      }}
    >
      <Text style={{ color: "#FF4444", textAlign: "center", marginTop: 10 }}>
        CANCEL EDIT
      </Text>
    </TouchableOpacity>
  )}
</View>

{/* SAVED TEAMS LIBRARY */}
<View style={{
  marginTop: 15,
  padding: 12,
  backgroundColor: theme.input,
  borderRadius: 9,
}}>
  <Text style={styles.fieldLabel}>MY SAVED TEAMS</Text>

  <TextInput
    style={styles.aiFieldInput}
    value={savedTeamSearch}
    onChangeText={setSavedTeamSearch}
    placeholder="Search my saved teams..."
    placeholderTextColor={theme.muted}
    autoCapitalize="words"
  />

  {savedTeamsLoading ? (
    <Text style={styles.aiEmptyText}>Loading saved teams...</Text>
  ) : (
    savedTeams
      .filter((team) =>
        team.name.toLowerCase().includes(savedTeamSearch.trim().toLowerCase())
      )
      .map((team) => (
        <View
          key={team.id}
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingVertical: 10,
            borderBottomWidth: 1,
            borderBottomColor: theme.border,
          }}
        >
          <Text style={{ fontSize: 22, marginRight: 10 }}>⚽</Text>

          <Text style={{ color: theme.text, flex: 1, fontWeight: "800" }}>
            {team.name}
          </Text>

          <TouchableOpacity
            onPress={() => {
              if (!manualHomeTeam) {
                setManualHomeTeam(team);
              } else if (!manualAwayTeam) {
                setManualAwayTeam(team);
              } else {
                setManualHomeTeam(team);
                setManualAwayTeam(null);
              }
            }}
            style={{ backgroundColor: "#087CFF", padding: 8, borderRadius: 6 }}
          >
            <Text style={{ color: "#FFFFFF", fontSize: 9, fontWeight: "900" }}>
              SELECT
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => editSavedTeam(team)}
            style={{ padding: 8 }}
          >
            <Text style={{ color: "#E9B949", fontWeight: "900" }}>EDIT</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => deleteSavedTeam(team.id)}
            style={{ padding: 8 }}
          >
            <Text style={{ color: "#FF4444", fontWeight: "900" }}>✕</Text>
          </TouchableOpacity>
        </View>
      ))
  )}

  {!savedTeamsLoading && savedTeams.length === 0 && (
    <Text style={styles.aiEmptyText}>
      No saved teams yet. Add your first team above.
    </Text>
  )}
</View>

  <Text style={styles.fieldLabel}>MANUAL TEAM SEARCH</Text>

  <TextInput
    style={styles.aiFieldInput}
    value={teamSearchQuery}
    onChangeText={setTeamSearchQuery}
    placeholder="Search team name e.g. Barcelona"
    placeholderTextColor={theme.muted}
    autoCapitalize="words"
  />

  <TouchableOpacity
    style={styles.aiGenerateButton}
    onPress={searchFootballTeams}
    disabled={teamSearchLoading}
  >
    <Text style={styles.aiGenerateButtonText}>
      {teamSearchLoading ? "SEARCHING TEAMS..." : "SEARCH TEAMS"}
    </Text>
  </TouchableOpacity>

  {teamSearchResults.length > 0 && (
    <View style={{ marginTop: 12 }}>
      {teamSearchResults.map((team) => (
        <View
          key={team.teamId}
          style={{
            flexDirection: "row",
            alignItems: "center",
            padding: 10,
            borderBottomWidth: 1,
            borderBottomColor: theme.border,
          }}
        >
          {team.crest ? (
            <Image
              source={{ uri: team.crest }}
              style={{ width: 35, height: 35, marginRight: 10 }}
              resizeMode="contain"
            />
          ) : (
            <View style={{
              width: 35,
              height: 35,
              marginRight: 10,
              justifyContent: "center",
              alignItems: "center",
            }}>
              <Text>⚽</Text>
            </View>
          )}

          <Text style={[styles.aiEmptyText, { flex: 1, color: theme.text }]}>
            {team.name}
          </Text>

          <TouchableOpacity
            style={{
              backgroundColor: "#087CFF",
              padding: 9,
              borderRadius: 6,
            }}
            onPress={() => {
              if (!manualHomeTeam) {
                setManualHomeTeam(team);
              } else if (!manualAwayTeam) {
                setManualAwayTeam(team);
              } else {
                setManualHomeTeam(team);
                setManualAwayTeam(null);
              }
            }}
          >
            <Text style={{ color: "#FFFFFF", fontSize: 9, fontWeight: "900" }}>
              SELECT
            </Text>
          </TouchableOpacity>
        </View>
      ))}
    </View>
  )}

  <View style={{ marginTop: 18, padding: 12, backgroundColor: theme.input, borderRadius: 9 }}>
    <Text style={styles.fieldLabel}>MANUAL FIXTURE</Text>

 <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
  <Text style={styles.aiEmptyText}>
    HOME: {manualHomeTeam ? manualHomeTeam.name : "Not selected"}
  </Text>

  {manualHomeTeam && (
    <TouchableOpacity onPress={() => setManualHomeTeam(null)}>
      <Text style={{ color: "#FF4444", fontWeight: "900" }}>
        ✕ REMOVE
      </Text>
    </TouchableOpacity>
  )}
</View>

<View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
  <Text style={styles.aiEmptyText}>
    AWAY: {manualAwayTeam ? manualAwayTeam.name : "Not selected"}
  </Text>

  {manualAwayTeam && (
    <TouchableOpacity onPress={() => setManualAwayTeam(null)}>
      <Text style={{ color: "#FF4444", fontWeight: "900" }}>
        ✕ REMOVE
      </Text>
    </TouchableOpacity>
  )}
</View>

    <TouchableOpacity
      style={styles.aiGenerateButton}
      onPress={addManualFixture}
    >
      <Text style={styles.aiGenerateButtonText}>ADD MANUAL FIXTURE</Text>
    </TouchableOpacity>
  </View>

  <Text style={[styles.fieldLabel, { marginTop: 20 }]}>
    AVAILABLE FIXTURES
  </Text>

  {availableFixtures.length === 0 ? (
    <View style={styles.aiEmptyBox}>
      <Text style={styles.aiEmptyIcon}>⚽</Text>
      <Text style={styles.aiEmptyTitle}>NO FIXTURES LOADED</Text>
      <Text style={styles.aiEmptyText}>
        Load fixtures or add a manual fixture above.
      </Text>
    </View>
  ) : (
    <View style={styles.aiEmptyBox}>
      {availableFixtures.map((fixture) => (
        <TouchableOpacity
          key={fixture.fixtureId}
          onPress={() => {
            setSelectedFixtureIds((previous) =>
              previous.includes(fixture.fixtureId)
                ? previous.filter((id) => id !== fixture.fixtureId)
                : [...previous, fixture.fixtureId]
            );
          }}
          style={{
            width: "100%",
            padding: 12,
            borderBottomWidth: 1,
            borderBottomColor: theme.border,
            backgroundColor: selectedFixtureIds.includes(fixture.fixtureId)
              ? "#173B2B"
              : "transparent",
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center" }}>
            {fixture.homeTeamCrest ? (
              <Image
                source={{ uri: fixture.homeTeamCrest }}
                style={{ width: 28, height: 28, marginRight: 7 }}
                resizeMode="contain"
              />
            ) : null}

            <Text style={{ color: theme.text, fontSize: 12, fontWeight: "900" }}>
              {fixture.homeTeam} vs {fixture.awayTeam}
            </Text>

            {fixture.awayTeamCrest ? (
              <Image
                source={{ uri: fixture.awayTeamCrest }}
                style={{ width: 28, height: 28, marginLeft: 7 }}
                resizeMode="contain"
              />
            ) : null}
          </View>

          <Text style={styles.aiEmptyText}>
            {fixture.league} · {fixture.country}
          </Text>

          <Text style={styles.aiEmptyText}>
            {selectedFixtureIds.includes(fixture.fixtureId)
              ? "✓ SELECTED"
              : "TAP TO SELECT"}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  )}
</View>
       
<View style={styles.aiSectionCard}>
  <Text style={styles.aiSectionTitle}>
    03. ENTER YOUR PREDICTIONS
  </Text>

  <Text style={styles.aiBodyText}>
    Your selected fixtures will appear here. Type any prediction you want for each match.
  </Text>

  {selectedFixtureIds.length === 0 ? (
    <View style={styles.aiEmptyBox}>
      <Text style={styles.aiEmptyTitle}>
        NO SELECTED MATCHES
      </Text>
      <Text style={styles.aiEmptyText}>
        Select fixtures above to add your predictions.
      </Text>
    </View>
  ) : (
    selectedFixtureIds.map((fixtureId) => {
      const fixture = availableFixtures.find(
        (item) => item.fixtureId === fixtureId
      );

      if (!fixture) return null;

      return (
        <View
          key={fixtureId}
          style={{
            backgroundColor: theme.input,
            padding: 13,
            borderRadius: 9,
            marginTop: 12,
          }}
        >
          <View style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
          }}>
            {fixture.homeTeamCrest ? (
              <Image
                source={{ uri: fixture.homeTeamCrest }}
                style={{ width: 28, height: 28, marginRight: 7 }}
                resizeMode="contain"
              />
            ) : null}

            <Text style={{
              color: theme.text,
              fontWeight: "900",
              fontSize: 12,
            }}>
              {fixture.homeTeam} vs {fixture.awayTeam}
            </Text>

            {fixture.awayTeamCrest ? (
              <Image
                source={{ uri: fixture.awayTeamCrest }}
                style={{ width: 28, height: 28, marginLeft: 7 }}
                resizeMode="contain"
              />
            ) : null}
          </View>

          <Text style={[styles.fieldLabel, { marginTop: 14 }]}>
            PREDICTION
          </Text>

          <TextInput
            style={styles.aiFieldInput}
            value={
              selectedFixturePredictions[fixtureId]?.prediction || ""
            }
            onChangeText={(value) =>
              setSelectedFixturePredictions((previous) => ({
                ...previous,
                [fixtureId]: {
                  ...previous[fixtureId],
                  prediction: value,
                },
              }))
            }
            placeholder="Type any prediction you want"
            placeholderTextColor={theme.muted}
          />
        </View>
      );
    })
  )}
</View>

<View style={styles.aiSectionCard}>
  <Text style={styles.aiSectionHeading}>
    04. REVIEW YOUR PLAN
  </Text>

  <Text style={styles.aiBodyText}>
    Once your fixtures and predictions are ready,
    continue to Review & Publish.
  </Text>

  <TouchableOpacity
    style={styles.generatorButton}
    onPress={prepareAiSelections}
  >
    <Text style={styles.generatorButtonText}>
      GO TO REVIEW & PUBLISH →
    </Text>
  </TouchableOpacity>
</View>

<TouchableOpacity
  style={styles.reviewBackButton}
  onPress={() => setScreen("adminDashboard")}
>
  <Text style={styles.reviewBackText}>
    BACK TO ADMIN DASHBOARD
  </Text>
</TouchableOpacity>
  </ScrollView>
 )}
      {/* MANAGE PLANS */}
      {screen === "managePlans" && (
        <ScrollView
          contentContainerStyle={styles.manageContainer}
          keyboardShouldPersistTaps="handled"
        >
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => setScreen("adminDashboard")}
          >
            <Text style={styles.backText}>← Back to Dashboard</Text>
          </TouchableOpacity>

          <Text style={styles.reviewEyebrow}>LEGIT HUB ADMIN</Text>
          <Text style={styles.reviewTitle}>MANAGE PLANS</Text>
          <Text style={styles.reviewSubtitle}>
            Create, edit, save and publish your football plans.
          </Text>

          {/* PLAN COUNTS */}
          <View style={styles.planCountRow}>
            <View style={styles.planCountCard}>
              <Text style={styles.planCountNumber}>{plans.length}</Text>
              <Text style={styles.planCountLabel}>ALL PLANS</Text>
            </View>

            <View style={styles.planCountCard}>
              <Text style={styles.planCountNumber}>
                {plans.filter((p) => p.plan_type === "free").length}
              </Text>
              <Text style={styles.planCountLabel}>FREE PLANS</Text>
            </View>

            <View style={styles.planCountCard}>
              <Text style={styles.planCountNumber}>
                {plans.filter((p) => p.plan_type === "paid").length}
              </Text>
              <Text style={styles.planCountLabel}>PAID PLANS</Text>
            </View>
          </View>

{/* REFRESH LIVE MATCH STATUSES */}
<TouchableOpacity
  onPress={refreshFootballLiveStatus}
  style={{
    backgroundColor: "#48CAE4",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 18,
    marginBottom: 15,
  }}
>
  <Text style={{
    color: "#06152B",
    fontWeight: "900",
    fontSize: 14,
  }}>
    REFRESH LIVE MATCHES
  </Text>
</TouchableOpacity>

          {/* PLAN FORM */}
          <View style={styles.automationCard}>
            <Text style={styles.automationTitle}>
              {selectedPlanId ? "EDIT PLAN" : "CREATE NEW PLAN"}
            </Text>

            <Text style={styles.fieldLabel}>PLAN TITLE</Text>
            <TextInput
              style={styles.reviewInput}
              placeholder="Enter plan title"
              placeholderTextColor={theme.muted}
              value={planTitle}
              onChangeText={setPlanTitle}
            />

            <Text style={styles.fieldLabel}>PLAN TYPE</Text>
            <View style={styles.filterRow}>
              {["Free", "Paid"].map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.filterButton,
                    reviewPlanType === type && styles.filterSelected,
                  ]}
                  onPress={() => {
                    setReviewPlanType(type);
                    if (type === "Free") setPlanPrice("0");
                  }}
                >
                  <Text
                    style={[
                      styles.filterText,
                      reviewPlanType === type &&
                        styles.filterSelectedText,
                    ]}
                  >
                    {type.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {reviewPlanType === "Paid" && (
              <>
                <Text style={styles.fieldLabel}>PLAN PRICE (GHS)</Text>
                <TextInput
                  style={styles.reviewInput}
                  placeholder="Enter price in GHS"
                  placeholderTextColor={theme.muted}
                  keyboardType="decimal-pad"
                  value={planPrice}
                  onChangeText={setPlanPrice}
                />
              </>
            )}

            <Text style={styles.fieldLabel}>SPOTYBET BOOKING CODE</Text>
            <TextInput
              style={styles.reviewInput}
              placeholder="Enter booking code"
              placeholderTextColor={theme.muted}
              value={bookingCode}
              onChangeText={setBookingCode}
              autoCapitalize="characters"
            />

            <Text style={styles.fieldLabel}>PLAN STATUS</Text>
            <View style={styles.filterRow}>
              {["pending", "approved", "rejected"].map((status) => (
                <TouchableOpacity
                  key={status}
                  style={[
                    styles.filterButton,
                    planStatus === status && styles.filterSelected,
                  ]}
                  onPress={() => setPlanStatus(status)}
                >
                  <Text
                    style={[
                      styles.filterText,
                      planStatus === status &&
                        styles.filterSelectedText,
                    ]}
                  >
                    {status.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.generatorButton}
              onPress={savePlan}
              disabled={plansLoading}
            >
              <Text style={styles.generatorButtonText}>
                {plansLoading ? "SAVING..." : "SAVE PLAN DETAILS"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.reviewBackButton}
              onPress={() => setScreen("aiGenerator")}
            >
              <Text style={styles.reviewBackText}>
                OPEN AI GENERATOR →
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.generatorButton}
              onPress={() => setScreen("reviewPlans")}
            >
              <Text style={styles.generatorButtonText}>
                REVIEW & PUBLISH PLAN →
              </Text>
            </TouchableOpacity>

            {selectedPlanId && (
              <TouchableOpacity
                style={styles.reviewBackButton}
                onPress={resetPlanForm}
              >
                <Text style={styles.reviewBackText}>
                  CANCEL EDIT / NEW PLAN
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* MESSAGES */}
          {!!plansMessage && (
            <View style={styles.statusGuideCard}>
              <Text style={styles.statusGuideText}>
                {plansMessage}
              </Text>
            </View>
          )}

          {/* SEARCH */}
          <Text style={styles.fieldLabel}>SEARCH PLANS</Text>
          <TextInput
            style={styles.reviewInput}
            placeholder="Search plan titles"
            placeholderTextColor={theme.muted}
            value={planSearch}
            onChangeText={setPlanSearch}
          />

          {/* FILTER */}
          <Text style={styles.fieldLabel}>FILTER PLANS</Text>
          <View style={styles.filterRow}>
            {filters.map((filter) => (
              <TouchableOpacity
                key={filter}
                style={[
                  styles.filterButton,
                  planFilter === filter && styles.filterSelected,
                ]}
                onPress={() => setPlanFilter(filter)}
              >
                <Text
                  style={[
                    styles.filterText,
                    planFilter === filter && styles.filterSelectedText,
                  ]}
                >
                  {filter.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* PLAN LIST */}
<Text style={styles.automationTitle}>
  SAVED PLANS ({plans.length})
</Text>

{plansLoading && (
  <Text style={styles.reviewSubtitle}>
    Loading plans...
  </Text>
)}

{!plansLoading &&
  plans
    .filter((plan) =>
      planFilter === "All" ||
      plan.plan_type === planFilter.toLowerCase()
    )
    .filter((plan) =>
      plan.title
        ?.toLowerCase()
        .includes(planSearch.trim().toLowerCase())
    )
    .map((plan) => (
      <View key={plan.id} style={styles.emptyPlanCard}>
        <Text style={styles.emptyPlanTitle}>
          {plan.title}
        </Text>

        <Text style={styles.emptyPlanText}>
          TYPE: {plan.plan_type.toUpperCase()}
        </Text>

        <Text style={styles.emptyPlanText}>
          PRICE: {plan.plan_type === "free"
            ? "FREE"
            : `GH₵${Number(plan.price).toFixed(2)}`}
        </Text>

        <Text style={styles.emptyPlanText}>
          STATUS: {plan.status.toUpperCase()}
        </Text>

{/* MANUAL PREDICTION RESULTS */}
{adminSelections
  .filter((selection) => selection.plan_id === plan.id)
  .map((selection, index) => (
    <View
      key={selection.id || index}
      style={{
        backgroundColor: "#102D52",
        padding: 12,
        borderRadius: 10,
        marginTop: 12,
      }}
    >
      <Text style={{
        color: "#FFFFFF",
        fontWeight: "bold",
        fontSize: 14,
        marginBottom: 8,
      }}>
        {selection.home_team || "Home Team"} vs {selection.away_team || "Away Team"}
      </Text>

      <Text style={{ color: "#B8CBE3", marginBottom: 10 }}>
        Prediction: {selection.prediction || "Not specified"}
      </Text>

      <Text style={{
        color: "#FFFFFF",
        fontWeight: "bold",
        marginBottom: 10,
      }}>
        RESULT: {(selection.settlement_status || "pending").toUpperCase()}
      </Text>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7 }}>
        {[
          { value: "won", color: "#16A34A" },
          { value: "lost", color: "#DC2626" },
          { value: "void", color: "#64748B" },
          { value: "pending", color: "#2563EB" },
        ].map((item) => (
          <TouchableOpacity
            key={item.value}
            onPress={() => markPredictionResult(selection.id, item.value)}
            style={{
              backgroundColor: item.color,
              paddingVertical: 10,
              paddingHorizontal: 13,
              borderRadius: 7,
            }}
          >
            <Text style={{ color: "#FFFFFF", fontWeight: "bold", fontSize: 12 }}>
              {item.value.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  ))}

        <TouchableOpacity
          style={styles.generatorButton}
          onPress={() => editPlan(plan)}
        >
          <Text style={styles.generatorButtonText}>
            EDIT THIS PLAN
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.reviewBackButton}
          onPress={() => deletePlan(plan)}
        >
          <Text style={styles.reviewBackText}>
            DELETE PLAN
          </Text>
        </TouchableOpacity>
      </View>
    ))}

{!plansLoading && plans.length === 0 && (
  <View style={styles.emptyPlanCard}>
    <Text style={styles.emptyPlanTitle}>
      NO PLANS CREATED YET
    </Text>
    <Text style={styles.emptyPlanText}>
      Create your first plan using the form above.
    </Text>
  </View>
)}

          {/* AUTOMATION NOTICE */}
          <View style={styles.automationCard}>
            <Text style={styles.automationTitle}>
              AUTOMATIC MATCH UPDATES
            </Text>
            <Text style={styles.automationText}>
              Football fixtures, live scores and final results
              will be connected through the football data API.
            </Text>
            <Text style={styles.automationStatus}>
              FOOTBALL API: NOT CONNECTED
            </Text>
          </View>

          <TouchableOpacity
            style={styles.reviewBackButton}
            onPress={() => setScreen("adminDashboard")}
          >
            <Text style={styles.reviewBackText}>
              BACK TO ADMIN DASHBOARD
            </Text>
          </TouchableOpacity>
        </ScrollView>
      )}

     
      {/* REVIEW & PUBLISH */}
     {screen === "reviewPublish" && (
        <ScrollView
          contentContainerStyle={styles.reviewContainer}
          keyboardShouldPersistTaps="handled"
        >
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => setScreen("adminDashboard")}
          >
            <Text style={styles.backText}>← Back to Dashboard</Text>
          </TouchableOpacity>

          <Text style={styles.reviewEyebrow}>LEGIT HUB ADMIN</Text>
          <Text style={styles.reviewTitle}>REVIEW & PUBLISH</Text>
          <Text style={styles.reviewSubtitle}>
            Review your selections, edit predictions and publish your plan.
          </Text>

          {/* AI CONNECTION STATUS */}
          <View style={styles.connectionCard}>
            <View style={styles.connectionRow}>
              <View style={styles.statusDot} />
              <Text style={styles.connectionTitle}>AI SUGGESTIONS</Text>
            </View>
            <Text style={styles.connectionStatus}>
              {aiSelections.length > 0
                ? "SELECTIONS AVAILABLE"
                : "WAITING FOR AI CONNECTION"}
            </Text>
            <Text style={styles.connectionDescription}>
              {aiSelections.length > 0
                ? "Review and edit your prepared selections below."
                : "Prepare selections in the AI Generator. Live AI generation still requires an AI API connection."}
            </Text>
          </View>

          {/* PLAN DETAILS */}
          <View style={styles.reviewSection}>
            <Text style={styles.reviewSectionTitle}>
              01. PLAN DETAILS
            </Text>

            <Text style={styles.fieldLabel}>PLAN TITLE</Text>
            <TextInput
              style={styles.reviewInput}
              placeholder="Enter plan title"
              placeholderTextColor={theme.muted}
              value={planTitle}
              onChangeText={setPlanTitle}
            />
                <Text style={styles.fieldLabel}>PLAN COLOUR</Text>

<View style={{ flexDirection: "row", gap: 12, marginBottom: 15 }}>
  <TouchableOpacity
    onPress={() => setPlanColor("#1FD655")}
    style={{
      flex: 1,
      padding: 12,
      borderRadius: 8,
      backgroundColor: "#1FD655",
      borderWidth: planColor === "#1FD655" ? 3 : 1,
      borderColor: "#FFFFFF",
      alignItems: "center",
    }}
  >
    <Text style={{ color: "#06152B", fontWeight: "900" }}>
      {planColor === "#1FD655" ? "✓ GREEN" : "GREEN"}
    </Text>
  </TouchableOpacity>

  <TouchableOpacity
    onPress={() => setPlanColor("#BE2ED6")}
    style={{
      flex: 1,
      padding: 12,
      borderRadius: 8,
      backgroundColor: "#BE2ED6",
      borderWidth: planColor === "#BE2ED6" ? 3 : 1,
      borderColor: "#FFFFFF",
      alignItems: "center",
    }}
  >
    <Text style={{ color: "#FFFFFF", fontWeight: "900" }}>
      {planColor === "#BE2ED6" ? "✓ PURPLE" : "PURPLE"}
    </Text>
  </TouchableOpacity>
      
      <TouchableOpacity
  onPress={() => setPlanColor("#9F0202")}
  style={{
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: "#9F0202",
    borderWidth: planColor === "#9F0202" ? 3 : 1,
    borderColor: "#FFFFFF",
    alignItems: "center",
  }}
>
  <Text style={{ color: "#FFFFFF", fontWeight: "900" }}>
    {planColor === "#9F0202" ? "✓ DEEP RED" : "DEEP RED"}
  </Text>
</TouchableOpacity>
</View>
            <Text style={styles.fieldLabel}>PLAN TYPE</Text>
            <View style={styles.planTypeRow}>
              {["Free", "Paid"].map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.planTypeButton,
                    reviewPlanType === type && styles.planTypeSelected,
                  ]}
                  onPress={() => {
                    setReviewPlanType(type);
                    if (type === "Free") setPlanPrice("0");
                  }}
                >
                  <Text
                    style={[
                      styles.planTypeText,
                      reviewPlanType === type &&
                        styles.planTypeSelectedText,
                    ]}
                  >
                    {type.toUpperCase()} PLAN
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {reviewPlanType === "Paid" && (
              <>
                <Text style={styles.fieldLabel}>PLAN PRICE (GHS)</Text>
                <TextInput
                  style={styles.reviewInput}
                  placeholder="Enter plan price"
                  placeholderTextColor={theme.muted}
                  keyboardType="decimal-pad"
                  value={planPrice}
                  onChangeText={setPlanPrice}
                />
              </>
            )}

            <Text style={styles.fieldLabel}>SPORTYBET BOOKING CODE</Text>
            <TextInput
              style={styles.reviewInput}
              placeholder="Enter confirmed booking code"
              placeholderTextColor={theme.muted}
              value={bookingCode}
              onChangeText={setBookingCode}
              autoCapitalize="characters"
            />
          </View>

          {/* SELECTION REVIEW */}
          <View style={styles.reviewSection}>
            <Text style={styles.reviewSectionTitle}>
              02. PREDICTION SELECTIONS
            </Text>

            <Text style={styles.reviewSubtitle}>
              {reviewSelections.length > 0
                ? reviewSelections.length
                : aiSelections.length}{" "}
              selections prepared
            </Text>

            {(reviewSelections.length > 0
              ? reviewSelections
              : aiSelections
            ).map((item, index) => (
              <View
                key={item.id || index}
                style={styles.emptyPlanCard}
              >
                <Text style={styles.emptyPlanTitle}>
                  SELECTION {index + 1}
                </Text>

             <Text style={styles.fieldLabel}>MATCH</Text>
<TextInput
  style={styles.reviewInput}
  multiline
  textAlignVertical="top"
  placeholder="Enter match"
                  placeholderTextColor={theme.muted}
                  value={item.match || ""}
                  onChangeText={(value) => {
                    const base = reviewSelections.length > 0
                      ? reviewSelections
                      : aiSelections;

                    const updated = base.map((selection, i) =>
                      i === index
                        ? { ...selection, match: value }
                        : selection
                    );

                    setReviewSelections(updated);
                  }}
                />


                <Text style={styles.fieldLabel}>PREDICTION</Text>
                <TextInput
                  style={styles.reviewInput}
                  placeholder="Enter prediction"
                  placeholderTextColor={theme.muted}
                  value={item.prediction || ""}
                  onChangeText={(value) => {
                    const base = reviewSelections.length > 0
                      ? reviewSelections
                      : aiSelections;

                    setReviewSelections(
                      base.map((selection, i) =>
                        i === index
                          ? { ...selection, prediction: value }
                          : selection
                      )
                    );
                  }}
                />

              
                <Text style={styles.fieldLabel}>CONFIDENCE</Text>
                <TextInput
                  style={styles.reviewInput}
                  placeholder="Enter confidence level"
                  placeholderTextColor={theme.muted}
                  value={item.confidence || ""}
                  onChangeText={(value) => {
                    const base = reviewSelections.length > 0
                      ? reviewSelections
                      : aiSelections;

                    setReviewSelections(
                      base.map((selection, i) =>
                        i === index
                          ? { ...selection, confidence: value }
                          : selection
                      )
                    );
                  }}
                />

                <Text style={styles.fieldLabel}>ANALYSIS</Text>
                <TextInput
                  style={styles.reviewInput}
                  placeholder="Enter match analysis"
                  placeholderTextColor={theme.muted}
                  multiline
                  value={item.analysis || ""}
                  onChangeText={(value) => {
                    const base = reviewSelections.length > 0
                      ? reviewSelections
                      : aiSelections;

                    setReviewSelections(
                      base.map((selection, i) =>
                        i === index
                          ? { ...selection, analysis: value }
                          : selection
                      )
                    );
                  }}
                />

                <TouchableOpacity
                  style={styles.reviewBackButton}
                  onPress={() => {
                    const base = reviewSelections.length > 0
                      ? reviewSelections
                      : aiSelections;

                    const updated = base.filter((_, i) => i !== index);

                    setReviewSelections(updated);
                    setAiSelections(updated);
                  }}
                >
                  <Text style={styles.reviewBackText}>
                    REMOVE SELECTION
                  </Text>
                </TouchableOpacity>
              </View>
            ))}

            {(reviewSelections.length > 0 || aiSelections.length > 0) && (
              <TouchableOpacity
                style={styles.generatorButton}
                onPress={() => {
                  const base = reviewSelections.length > 0
                    ? reviewSelections
                    : aiSelections;

                  if (base.length >= 45) {
                    setPlansMessage("Maximum 45 selections allowed.");
                    setPlansMessageType("error");
                    return;
                  }

                  const updated = [
  ...base,
  {
    id: `${Date.now()}`,
    match: "",
    prediction: "",
    confidence: "",
    analysis: "",
  },
];

                  setReviewSelections(updated);
                  setAiSelections(updated);
                }}
              >
                <Text style={styles.generatorButtonText}>
                  + ADD SELECTION
                </Text>
              </TouchableOpacity>
            )}

            {aiSelections.length === 0 &&
              reviewSelections.length === 0 && (
                <View style={styles.emptySuggestions}>
                  <Text style={styles.emptySuggestionIcon}>✦</Text>
                  <Text style={styles.emptySuggestionTitle}>
                    NO SELECTIONS YET
                  </Text>
                  <Text style={styles.emptySuggestionText}>
                    Go to the AI Generator and prepare your selections first.
                  </Text>
                </View>
              )}
          </View>

          {/* PUBLISHING */}
          <View style={styles.reviewSection}>
            <Text style={styles.reviewSectionTitle}>
              03. ADMIN APPROVAL
            </Text>

            <View style={styles.approvalNotice}>
              <Text style={styles.approvalNoticeTitle}>
                READY FOR ADMIN PUBLISHING
              </Text>
              <Text style={styles.approvalNoticeText}>
                Publishing requires a plan title, between 1 and 45 valid
                selections, a booking code and a valid price for paid plans.
              </Text>
            </View>

            <TouchableOpacity
              style={styles.generatorButton}
              onPress={saveAndPublishPlan}
              disabled={plansLoading}
            >
              <Text style={styles.generatorButtonText}>
                {plansLoading
                  ? "PUBLISHING..."
                  : "APPROVE & PUBLISH PLAN"}
              </Text>
            </TouchableOpacity>

            {!!plansMessage && (
              <Text style={styles.connectionDescription}>
                {plansMessage}
              </Text>
            )}
          </View>

          <TouchableOpacity
            style={styles.reviewBackButton}
            onPress={() => setScreen("aiGenerator")}
          >
            <Text style={styles.reviewBackText}>
              BACK TO AI GENERATOR
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.reviewBackButton}
            onPress={() => setScreen("managePlans")}
          >
            <Text style={styles.reviewBackText}>
              BACK TO MANAGE PLANS
            </Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* STATISTICS DASHBOARD */}
      {screen === "statistics" && (
        <ScrollView contentContainerStyle={styles.manageContainer}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => setScreen("adminDashboard")}
          >
            <Text style={styles.backText}>← Back to Dashboard</Text>
          </TouchableOpacity>

          <Text style={styles.reviewEyebrow}>LEGIT HUB ADMIN</Text>
          <Text style={styles.reviewTitle}>STATISTICS</Text>
          <Text style={styles.reviewSubtitle}>
            Monitor your real plan activity and website performance.
          </Text>

          <View style={styles.previewBanner}>
            <Text style={styles.previewBannerText}>
              LIVE DATABASE STATISTICS
            </Text>
            <Text style={styles.previewBannerSubtext}>
              Figures are retrieved from your Supabase database.
            </Text>
          </View>

          <Text style={styles.sectionHeading}>PLAN PERFORMANCE</Text>

          <View style={styles.statsGrid}>
            {[
              [statistics.totalPlans, "TOTAL PLANS"],
              [statistics.freePlans, "FREE PLANS"],
              [statistics.paidPlans, "PAID PLANS"],
              [statistics.totalUnlocks, "TOTAL UNLOCKS"],
            ].map(([number, label]) => (
              <View key={label} style={styles.statsCard}>
                <Text style={styles.statsNumber}>
                  {number}
                </Text>
                <Text style={styles.statsLabel}>
                  {label}
                </Text>
              </View>
            ))}
          </View>

          <Text style={styles.sectionHeading}>PAYMENT PERFORMANCE</Text>

          <View style={styles.statsLargeCard}>
            <Text style={styles.statsCardTitle}>
              PAYMENT REPORTS
            </Text>
            <Text style={styles.statsDescription}>
              Verified payment totals, revenue, successful payments and
              failed payments will appear here after secure payment
              verification is connected.
            </Text>
            <Text style={styles.automationStatus}>
              PAYMENT VERIFICATION: NOT CONNECTED
            </Text>
          </View>

          <Text style={styles.sectionHeading}>PAYMENT METHODS</Text>

          <View style={styles.statsLargeCard}>
            <View style={styles.paymentRow}>
              <Text style={styles.paymentName}>PAYSTACK</Text>
              <Text style={styles.paymentValue}>NOT CONNECTED</Text>
            </View>

            <View style={styles.statsDivider} />

            <View style={styles.paymentRow}>
              <Text style={styles.paymentName}>FLUTTERWAVE</Text>
              <Text style={styles.paymentValue}>NOT CONNECTED</Text>
            </View>

            <Text style={styles.statsDescription}>
              Payment method reports will update when both payment
              integrations are securely configured.
            </Text>
          </View>

          <Text style={styles.sectionHeading}>PLAN ACTIVITY</Text>

          <View style={styles.statsLargeCard}>
            <Text style={styles.statsCardTitle}>
              CURRENT PLAN TOTALS
            </Text>

            <View style={styles.paymentRow}>
              <Text style={styles.paymentName}>ALL PLANS</Text>
              <Text style={styles.paymentValue}>
                {statistics.totalPlans}
              </Text>
            </View>

            <View style={styles.statsDivider} />

            <View style={styles.paymentRow}>
              <Text style={styles.paymentName}>FREE PLANS</Text>
              <Text style={styles.paymentValue}>
                {statistics.freePlans}
              </Text>
            </View>

            <View style={styles.statsDivider} />

            <View style={styles.paymentRow}>
              <Text style={styles.paymentName}>PAID PLANS</Text>
              <Text style={styles.paymentValue}>
                {statistics.paidPlans}
              </Text>
            </View>

            <View style={styles.statsDivider} />

            <View style={styles.paymentRow}>
              <Text style={styles.paymentName}>TOTAL UNLOCKS</Text>
              <Text style={styles.paymentValue}>
                {statistics.totalUnlocks}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.generatorButton}
            onPress={async () => {
              await loadStatistics();
            }}
          >
            <Text style={styles.generatorButtonText}>
              ↻ REFRESH STATISTICS
            </Text>
          </TouchableOpacity>

          {!!plansMessage && (
            <Text style={styles.connectionDescription}>
              {plansMessage}
            </Text>
          )}

          <View style={styles.automationCard}>
            <Text style={styles.automationTitle}>
              DATABASE CONNECTION
            </Text>
            <Text style={styles.automationText}>
              Plan and unlock figures are retrieved from Supabase.
              Payment reports and revenue require verified transactions.
            </Text>
            <Text style={styles.automationStatus}>
              SUPABASE: CONNECTED IN APP
            </Text>
          </View>

          <TouchableOpacity
            style={styles.reviewBackButton}
            onPress={() => setScreen("adminDashboard")}
          >
            <Text style={styles.reviewBackText}>
              BACK TO ADMIN DASHBOARD
            </Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* TELEGRAM SUPPORT */}
      {screen === "support" && (
     <ScrollView
  style={{ flex: 1, backgroundColor: theme.background }}
  contentContainerStyle={styles.sectionPage}
>
          <TouchableOpacity style={styles.backButton} onPress={goHome}>
            <Text style={styles.backText}>← Back to LEGIT HUB</Text>
          </TouchableOpacity>

          <View style={styles.sectionPageCard}>
            <View style={styles.adminIcon}>
              <Text style={styles.adminIconText}>?</Text>
            </View>

            <Text style={styles.sectionPageTitle}>LEGIT HUB SUPPORT</Text>

            <Text style={styles.sectionPageDescription}>
              Need help with your account, subscriptions, payments or
              booking codes? Contact the LEGIT HUB support team directly
              on Telegram.
            </Text>

            <View style={styles.supportContactBox}>
              <Text style={styles.supportContactLabel}>
                OFFICIAL TELEGRAM SUPPORT
              </Text>
              <Text style={styles.supportHandle}>
                @BIGBLAKK25
              </Text>
            </View>

            <TouchableOpacity
              style={styles.supportTelegramButton}
              onPress={openSupportTelegram}
            >
              <Text style={styles.supportTelegramButtonText}>
                ✈  CHAT WITH US ON TELEGRAM
              </Text>
            </TouchableOpacity>

            <Text style={styles.supportNote}>
              Tap the button above to open our Telegram chat.
              We are ready to assist you.
            </Text>
          </View>
        </ScrollView>
      )}

   {/* WRITE CUSTOMER TESTIMONIAL */}
{screen === "writeTestimonial" && (
  <ScrollView contentContainerStyle={styles.sectionPage}>
    <TouchableOpacity
      style={styles.backButton}
      onPress={goHome}
    >
      <Text style={styles.backText}>← Back to LEGIT HUB</Text>
    </TouchableOpacity>

    <View style={styles.sectionPageCard}>
    <Text style={{
  color: "#E9B949",
  fontSize: 22,
  fontWeight: "900",
  textAlign: "center",
}}>
 
  WRITE A TESTIMONIAL
</Text>

<Text style={{
  color: "#E9B949",
  fontSize: 13,
  textAlign: "center",
  marginTop: 10,
  marginBottom: 18,
}}>
  Share your experience with the LEGIT HUB community.
</Text>

      <TextInput
        placeholder="Your name"
        style={[styles.input, { color: "#E9B949" }]}
        value={testimonialName}
        onChangeText={setTestimonialName}
      />

      <TextInput
        placeholder="Write your experience..."
        placeholderTextColor="#8FA394"
        value={testimonialReview}
        onChangeText={setTestimonialReview}
        multiline
        style={[styles.input, { minHeight: 120, textAlignVertical: "top", color: "#E9B949" }]}
      />

      <Text style={{ color: "#E9B949", marginBottom: 10 }}>
  Your rating
</Text>

      <View style={{ flexDirection: "row", marginBottom: 18 }}>
        {[1, 2, 3, 4, 5].map((rating) => (
          <TouchableOpacity
            key={rating}
            onPress={() => setTestimonialRating(String(rating))}
            style={{ padding: 7 }}
          >
            <Text style={{
              color: rating <= Number(testimonialRating) ? "#E9B949" : "#607565",
              fontSize: 25,
            }}>
              ★
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={styles.primaryButton}
        onPress={submitCustomerTestimonial}
      >
        <Text style={styles.primaryButtonText}>
          SUBMIT MY TESTIMONIAL
        </Text>
      </TouchableOpacity>

      {!!testimonialMessage && (
        <Text style={{ color: "#E9B949", marginTop: 15 }}>
          {testimonialMessage}
        </Text>
      )}
    </View>
  </ScrollView>
)}
{/* LEAGUE TABLES */}
{screen === "leagueTables" && (
  <ScrollView contentContainerStyle={styles.sectionPage}>
    <TouchableOpacity style={styles.backButton} onPress={goHome}>
      <Text style={styles.backText}>← Back to LEGIT HUB</Text>
    </TouchableOpacity>

    <View style={styles.sectionPageCard}>
      <View style={styles.adminIcon}>
        <Text style={styles.adminIconText}>🏆</Text>
      </View>

      <Text style={styles.sectionPageTitle}>
        FOOTBALL LEAGUE TABLES
      </Text>

      <Text style={styles.sectionPageDescription}>
        Follow your favourite competitions and check
        team positions throughout the season.
      </Text>

      <View style={styles.supportContactBox}>
        <Text style={styles.supportContactLabel}>
          LEAGUE STANDINGS
        </Text>

        {/* COMPETITION SELECTOR */}
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 12 }}>
          {[
            { code: "PL", name: "Premier League" },
            { code: "PD", name: "La Liga" },
            { code: "BL1", name: "Bundesliga" },
            { code: "SA", name: "Serie A" },
            { code: "FL1", name: "Ligue 1" },
            { code: "PPL", name: "Primeira Liga" },
            { code: "CL", name: "Champions League" },
          ].map((league) => (
            <TouchableOpacity
              key={league.code}
              onPress={() => setSelectedCompetition(league.code)}
              style={{
                backgroundColor:
                  selectedCompetition === league.code ? "#16A34A" : "#102719",
                padding: 10,
                borderRadius: 8,
                marginRight: 8,
                marginBottom: 8,
              }}
            >
              <Text style={{
                color: "#FFFFFF",
                fontWeight: "bold",
                fontSize: 12,
              }}>
                {league.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* LOADING AND ERROR */}
        {standingsLoading ? (
          <Text style={styles.supportNote}>
            Loading league standings...
          </Text>
        ) : standingsError ? (
          <Text style={{ color: "#F87171", marginTop: 12 }}>
            {standingsError}
          </Text>
        ) : (
          /* LEAGUE TABLE */
         <ScrollView
  horizontal
  showsHorizontalScrollIndicator={false}
  style={{ borderWidth: 0 }}
>
      
<View style={{ marginTop: 12, width: "100%" }}>
  <View style={{
    flexDirection: "row",
    backgroundColor: darkMode ? "#102719" : "#E5F2E7",
    paddingVertical: 10,
    paddingHorizontal: 5,
    borderRadius: 8,
  }}>
    {["POS", "TEAM", "MP", "W", "D", "L", "GD", "PTS"].map((heading) => (
      <Text
        key={heading}
        style={{
          color: darkMode ? "#4ADE80" : "#15803D",
          fontWeight: "bold",
          width: heading === "TEAM" ? 105 : 32,
          fontSize: 10,
          textAlign: "center",
        }}
      >
        {heading}
      </Text>
    ))}
  </View>

  {leagueStandings.map((team) => (
    <View
      key={team.team.id}
      style={{
        flexDirection: "row",
        paddingVertical: 9,
        paddingHorizontal: 5,
        borderBottomWidth: 1,
        borderBottomColor: darkMode ? "#245235" : "#C9DEC9",
        alignItems: "center",
      }}
    >
      {[
        team.position,
        team.team.shortName || team.team.name,
        team.playedGames,
        team.won,
        team.draw,
        team.lost,
        team.goalDifference,
        team.points,
      ].map((value, index) => (
        <View
          key={index}
          style={{
            width: index === 1 ? 105 : 32,
            flexDirection: index === 1 ? "row" : "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {index === 1 && team.team.crest && (
            <Image
              source={{ uri: team.team.crest }}
              style={{ width: 18, height: 18, marginRight: 4 }}
              resizeMode="contain"
            />
          )}

          <Text
            numberOfLines={1}
            style={{
              color: darkMode ? "#FFFFFF" : "#172D1D",
              fontSize: 11,
              fontWeight: index === 7 ? "bold" : "normal",
              textAlign: "center",
            }}
          >
            {value}
          </Text>
        </View>
      ))}
    </View>
  ))}
</View>
</ScrollView>
 )}
   </View>
    </View>
    </ScrollView>
   )}

    
    </SafeAreaView>
  );
}

const createStyles = (theme) =>
  StyleSheet.create({
    container: {
  flex: 1,
  backgroundColor: theme.background,
  minHeight: "100%",
},
    header: {
      height: 70,
      paddingHorizontal: 20,
      backgroundColor: theme.header,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      zIndex: 10,
    },
    logo: {
      fontSize: 25,
      fontWeight: "900",
      color: theme.text,
      letterSpacing: -0.8,
    },
    gold: { color: theme.accent },
    menuButton: { padding: 10 },
    menuIcon: { color: theme.text, fontSize: 27 },
    menu: {
      position: "absolute",
      top: 70,
      left: 0,
      bottom: 0,
      width: 270,
      maxWidth: "85%",
      backgroundColor: theme.menu,
      padding: 20,
      zIndex: 100,
      elevation: 12,
      borderRightWidth: 1,
      borderRightColor: theme.border,
    },
    menuHeading: {
      color: theme.accent,
      fontSize: 13,
      fontWeight: "900",
      letterSpacing: 2,
      marginBottom: 25,
      marginTop: 10,
    },
        menuUsername: {
      color: theme.text,
      fontSize: 15,
      fontWeight: "bold",
      marginBottom: 15,
      marginTop: -12,
    },
    menuItem: {
      paddingVertical: 19,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
      flexDirection: "row",
      justifyContent: "space-between",
    },
    menuLink: {
      color: theme.text,
      fontSize: 15,
      fontWeight: "600",
    },
    arrow: { color: theme.accent, fontSize: 23 },
    divider: {
      height: 1,
      backgroundColor: theme.border,
      marginVertical: 20,
    },
    modeButton: { paddingVertical: 16 },
    emptyPage: { flex: 1 },

   
/* HOMEPAGE */
homeScroll: { flex: 1 },
homeContainer: { padding: 18, paddingBottom: 35 },

homeWelcome: {
  backgroundColor: "#102719",
  borderWidth: 1,
  borderColor: "#245235",
  borderRadius: 18,
  padding: 23,
  marginTop: 12,
  marginBottom: 25,
  alignItems: "center",
},
homeBrand: {
  color: "#FFFFFF",
  fontSize: 31,
  fontWeight: "900",
  letterSpacing: -1,
  textAlign: "center",
},
homeBrandGold: { color: "#4ADE80" },
homeAccentLine: {
  width: 65,
  height: 3,
  backgroundColor: "#16A34A",
  borderRadius: 3,
  marginTop: 16,
  marginBottom: 20,
},
homeTagline: {
  color: "#FFFFFF",
  fontSize: 24,
  fontWeight: "900",
  lineHeight: 32,
  textAlign: "center",
  letterSpacing: 0.5,
},
homeDescription: {
  color: "#C5D7C9",
  fontSize: 12,
  lineHeight: 20,
  textAlign: "center",
  marginTop: 15,
},
homeResponsible: {
  color: "#4ADE80",
  fontSize: 10,
  fontWeight: "900",
  letterSpacing: 1,
  marginTop: 20,
  textAlign: "center",
},
homeDateSection: { marginBottom: 25 },
homeSectionHeading: {
  color: theme.text,
  fontSize: 12,
  fontWeight: "900",
  letterSpacing: 1.2,
  marginBottom: 13,
},
homeDateRow: {
  flexDirection: "row",
  justifyContent: "space-between",
},
homeDateButton: {
  flex: 1,
  paddingVertical: 13,
  marginRight: 7,
  borderRadius: 7,
  borderWidth: 1,
  borderColor: theme.border,
  backgroundColor: theme.card,
  alignItems: "center",
},
homeDateButtonActive: {
  backgroundColor: "#166534",
  borderColor: "#4ADE80",
},
homeDateText: {
  color: theme.muted,
  fontSize: 9,
  fontWeight: "900",
},
homeDateTextActive: { color: "#FFFFFF" },

homePlanSection: { marginBottom: 24 },
homePlanHeadingRow: {
  flexDirection: "row",
  alignItems: "center",
  marginBottom: 13,
},
freePlanIndicator: {
  width: 4,
  height: 22,
  borderRadius: 3,
  backgroundColor: "#4ADE80",
  marginRight: 10,
},
paidPlanIndicator: {
  width: 4,
  height: 22,
  borderRadius: 3,
  backgroundColor: "#16A34A",
  marginRight: 10,
},
freePlanHeading: {
  color: "#4ADE80",
  fontSize: 16,
  fontWeight: "900",
  letterSpacing: 1,
},
paidPlanHeading: {
  color: "#16A34A",
  fontSize: 16,
  fontWeight: "900",
  letterSpacing: 1,
},

homeEmptyPlan: {
  backgroundColor: theme.card,
  borderWidth: 1,
  borderStyle: "dashed",
  borderColor: theme.border,
  borderRadius: 11,
  padding: 25,
  alignItems: "center",
},
homeEmptyIcon: {
  color: theme.accent,
  fontSize: 30,
  marginBottom: 12,
},
homeEmptyTitle: {
  color: theme.text,
  fontSize: 12,
  fontWeight: "900",
  textAlign: "center",
  marginBottom: 9,
},
homeEmptyDescription: {
  color: theme.muted,
  fontSize: 11,
  lineHeight: 18,
  textAlign: "center",
},
homeBottomNote: {
  backgroundColor: theme.card,
  borderWidth: 1,
  borderColor: theme.border,
  borderRadius: 9,
  padding: 16,
  marginTop: 3,
  alignItems: "center",
},
homeBottomTitle: {
  color: theme.accent,
  fontSize: 11,
  fontWeight: "900",
  marginBottom: 7,
},
homeBottomDescription: {
  color: theme.muted,
  fontSize: 10,
  lineHeight: 17,
  textAlign: "center",
},

    /* ADMIN LOGIN */
    loginContainer: {
      flexGrow: 1,
      justifyContent: "center",
      padding: 22,
    },
    backButton: { marginBottom: 25 },
    backText: {
      color: theme.accent,
      fontSize: 14,
      fontWeight: "700",
    },
    loginCard: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 14,
      padding: 25,
    },
    adminIcon: {
      width: 65,
      height: 65,
      borderRadius: 35,
      backgroundColor: "#17345C",
      justifyContent: "center",
      alignItems: "center",
      alignSelf: "center",
      marginBottom: 20,
    },
    adminIconText: { color: "#E9B949", fontSize: 34 },
    adminTitle: {
      color: theme.text,
      fontSize: 25,
      fontWeight: "900",
      textAlign: "center",
    },
    adminSubtitle: {
      color: theme.muted,
      textAlign: "center",
      fontSize: 12,
      marginTop: 10,
      marginBottom: 30,
    },
    inputGroup: { marginBottom: 20 },
    inputLabel: {
      color: theme.accent,
      fontSize: 11,
      fontWeight: "800",
      marginBottom: 10,
    },
    input: {
      height: 52,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.input,
      borderRadius: 7,
      paddingHorizontal: 14,
      color: theme.text,
      fontSize: 14,
    },
    passwordContainer: {
      height: 52,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.input,
      borderRadius: 7,
      paddingHorizontal: 14,
      flexDirection: "row",
      alignItems: "center",
    },
    passwordInput: {
      flex: 1,
      color: theme.text,
      fontSize: 14,
    },
    showPassword: {
      color: theme.accent,
      fontSize: 11,
      fontWeight: "800",
      padding: 8,
    },
    loginButton: {
      backgroundColor: "#087CFF",
      padding: 17,
      borderRadius: 7,
      alignItems: "center",
      marginTop: 8,
    },
    loginButtonText: {
      color: "#FFFFFF",
      fontWeight: "900",
      fontSize: 13,
    },
    securityText: {
      color: theme.muted,
      fontSize: 11,
      textAlign: "center",
      marginTop: 22,
    },
    noticeBox: {
      backgroundColor: theme.input,
      borderRadius: 8,
      padding: 12,
      marginTop: 15,
    },
    notice: {
      color: theme.accent,
      fontSize: 11,
      textAlign: "center",
      lineHeight: 17,
    },
    previewButton: {
  backgroundColor: "#0047AB",
  padding: 16,
  borderRadius: 7,
  alignItems: "center",
  marginTop: 22,
},
previewButtonText: {
  color: "#FFFFFF",
  fontWeight: "900",
  fontSize: 13,
},
    previewNote: {
      color: theme.muted,
      fontSize: 10,
      textAlign: "center",
      marginTop: 10,
      lineHeight: 15,
    },

    /* AUTHENTICATION */
    authContainer: {
      flexGrow: 1,
      padding: 20,
      paddingBottom: 35,
      justifyContent: "center",
    },
    authCard: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 14,
      padding: 22,
    },
    authIcon: {
      width: 62,
      height: 62,
      borderRadius: 32,
      backgroundColor: "#17345C",
      alignItems: "center",
      justifyContent: "center",
      alignSelf: "center",
      marginBottom: 17,
    },
    authIconText: {
      color: "#E9B949",
      fontSize: 32,
      fontWeight: "900",
    },
    authTitle: {
      color: theme.text,
      fontSize: 23,
      fontWeight: "900",
      textAlign: "center",
    },
    authSubtitle: {
      color: theme.muted,
      fontSize: 12,
      lineHeight: 19,
      textAlign: "center",
      marginTop: 9,
      marginBottom: 25,
    },
    inputHelp: {
      color: theme.muted,
      fontSize: 10,
      lineHeight: 16,
      marginTop: 8,
    },
    authPrimaryButton: {
      backgroundColor: "#087CFF",
      padding: 17,
      borderRadius: 8,
      alignItems: "center",
      marginTop: 12,
    },
    authPrimaryButtonText: {
      color: "#FFFFFF",
      fontSize: 13,
      fontWeight: "900",
    },
    authSwitchText: {
      color: theme.muted,
      fontSize: 12,
      textAlign: "center",
      marginTop: 23,
    },
    authSecondaryButton: {
      borderWidth: 1,
      borderColor: theme.accent,
      padding: 15,
      borderRadius: 8,
      alignItems: "center",
      marginTop: 11,
    },
    authSecondaryButtonText: {
      color: theme.accent,
      fontSize: 12,
      fontWeight: "900",
    },
    forgotPasswordButton: {
      alignSelf: "flex-end",
      paddingVertical: 5,
      marginTop: -8,
      marginBottom: 12,
    },
    forgotPasswordText: {
      color: theme.accent,
      fontSize: 11,
      fontWeight: "800",
    },
    authMessageBox: {
      padding: 12,
      borderRadius: 8,
      marginTop: 10,
      marginBottom: 8,
      borderWidth: 1,
    },
    successMessageBox: {
      backgroundColor: "#123B2E",
      borderColor: "#20B879",
    },
    errorMessageBox: {
      backgroundColor: "#421F27",
      borderColor: "#EF5350",
    },
    authMessageText: {
      fontSize: 11,
      lineHeight: 18,
      textAlign: "center",
    },
    successMessageText: { color: "#8AE6B9" },
    errorMessageText: { color: "#FFAAAA" },

    /* DASHBOARD */
    dashboardContainer: { padding: 20, paddingBottom: 35 },
    dashboardTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 15,
      marginBottom: 22,
    },
    dashboardEyebrow: {
      color: theme.accent,
      fontSize: 10,
      fontWeight: "900",
      letterSpacing: 1.5,
      marginBottom: 9,
    },
    dashboardTitle: {
      color: theme.text,
      fontSize: 23,
      fontWeight: "900",
    },
    dashboardSubtitle: {
      color: theme.muted,
      fontSize: 12,
      marginTop: 8,
    },
    dashboardCrown: {
      width: 48,
      height: 48,
      borderRadius: 25,
      backgroundColor: "#17345C",
      alignItems: "center",
      justifyContent: "center",
    },
    crownText: { color: "#E9B949", fontSize: 27 },
    previewBanner: {
      backgroundColor: "#122D4D",
      borderWidth: 1,
      borderColor: "#24558A",
      padding: 15,
      borderRadius: 9,
      marginBottom: 28,
    },
    previewBannerText: {
      color: "#65B5FF",
      fontSize: 12,
      fontWeight: "900",
      letterSpacing: 1,
    },
    previewBannerSubtext: {
      color: "#D5E8FF",
      fontSize: 11,
      marginTop: 6,
    },
    sectionHeading: {
      color: theme.muted,
      fontSize: 11,
      fontWeight: "900",
      letterSpacing: 1.4,
      marginBottom: 14,
    },
    dashboardCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 11,
      padding: 15,
      marginBottom: 13,
    },
    dashboardCardIcon: {
      width: 46,
      height: 46,
      borderRadius: 9,
      backgroundColor: "#17345C",
      alignItems: "center",
      justifyContent: "center",
      marginRight: 13,
    },
    dashboardIconText: {
      color: "#E9B949",
      fontSize: 25,
      fontWeight: "900",
    },
    dashboardCardContent: { flex: 1 },
    dashboardCardTitle: {
      color: theme.text,
      fontSize: 12,
      fontWeight: "900",
      lineHeight: 18,
    },
    dashboardCardDescription: {
      color: theme.muted,
      fontSize: 11,
      lineHeight: 16,
      marginTop: 5,
    },
    dashboardArrow: {
      color: theme.accent,
      fontSize: 26,
      marginLeft: 8,
    },
    automationCard: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 11,
      padding: 17,
      marginTop: 15,
    },
    automationTitle: {
      color: theme.text,
      fontSize: 12,
      fontWeight: "900",
      marginBottom: 10,
    },
    automationText: {
      color: theme.muted,
      fontSize: 12,
      lineHeight: 19,
    },
    automationStatus: {
      color: theme.accent,
      fontSize: 10,
      fontWeight: "900",
      marginTop: 14,
    },
    backToLoginButton: {
      padding: 16,
      alignItems: "center",
      marginTop: 15,
    },
    backToLoginText: {
      color: theme.accent,
      fontSize: 12,
      fontWeight: "800",
    },

    /* GENERAL SECTION */
    sectionPage: {
      flexGrow: 1,
      padding: 22,
      justifyContent: "center",
    },
    sectionPageCard: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 14,
      padding: 24,
    },
    sectionPageTitle: {
      color: theme.text,
      fontSize: 20,
      fontWeight: "900",
      textAlign: "center",
      marginBottom: 12,
    },
    sectionPageDescription: {
      color: theme.muted,
      fontSize: 13,
      lineHeight: 20,
      textAlign: "center",
    },

    /* TELEGRAM SUPPORT */
    supportContactBox: {
      backgroundColor: theme.input,
      borderWidth: 1,
      borderColor: "#229ED9",
      borderRadius: 9,
      padding: 16,
      alignItems: "center",
      marginTop: 22,
    },
    supportContactLabel: {
      color: theme.muted,
      fontSize: 10,
      fontWeight: "900",
      letterSpacing: 1,
    },
    supportHandle: {
      color: "#229ED9",
      fontSize: 20,
      fontWeight: "900",
      marginTop: 9,
    },
    supportTelegramButton: {
      backgroundColor: "#229ED9",
      padding: 17,
      borderRadius: 8,
      alignItems: "center",
      marginTop: 18,
    },
    supportTelegramButtonText: {
      color: "#FFFFFF",
      fontSize: 12,
      fontWeight: "900",
    },
    supportNote: {
      color: theme.muted,
      fontSize: 11,
      lineHeight: 18,
      textAlign: "center",
      marginTop: 16,
    },

    /* REVIEW AND PLAN STYLES */
    reviewContainer: { padding: 20, paddingBottom: 40 },
    reviewEyebrow: {
      color: theme.accent,
      fontSize: 11,
      fontWeight: "900",
      letterSpacing: 2,
      marginBottom: 8,
    },
    reviewTitle: {
      color: theme.text,
      fontSize: 25,
      fontWeight: "900",
    },
    reviewSubtitle: {
      color: theme.muted,
      fontSize: 12,
      lineHeight: 19,
      marginTop: 9,
      marginBottom: 22,
    },
    connectionCard: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 11,
      padding: 17,
      marginBottom: 22,
    },
    connectionRow: {
      flexDirection: "row",
      alignItems: "center",
    },
    statusDot: {
      width: 9,
      height: 9,
      borderRadius: 5,
      backgroundColor: "#E9B949",
      marginRight: 9,
    },
    connectionTitle: {
      color: theme.text,
      fontSize: 12,
      fontWeight: "900",
    },
    connectionStatus: {
      color: theme.accent,
      fontSize: 11,
      fontWeight: "900",
      marginTop: 13,
    },
    connectionDescription: {
      color: theme.muted,
      fontSize: 12,
      lineHeight: 19,
      marginTop: 8,
    },
    reviewSection: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 11,
      padding: 17,
      marginBottom: 17,
    },
    reviewSectionTitle: {
      color: theme.accent,
      fontSize: 12,
      fontWeight: "900",
      letterSpacing: 0.8,
      marginBottom: 17,
    },
    emptySuggestions: {
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: theme.border,
      borderRadius: 9,
      padding: 22,
      alignItems: "center",
      backgroundColor: theme.input,
    },
    emptySuggestionIcon: {
      color: theme.accent,
      fontSize: 31,
      marginBottom: 9,
    },
    emptySuggestionTitle: {
      color: theme.text,
      fontSize: 13,
      fontWeight: "900",
      marginBottom: 9,
    },
    emptySuggestionText: {
      color: theme.muted,
      fontSize: 11,
      lineHeight: 18,
      textAlign: "center",
    },
    featureList: { marginTop: 19 },
    featureListTitle: {
      color: theme.text,
      fontSize: 11,
      fontWeight: "900",
      marginBottom: 12,
    },
    featureItem: {
      color: theme.muted,
      fontSize: 11,
      lineHeight: 23,
    },
    fieldLabel: {
      color: theme.muted,
      fontSize: 10,
      fontWeight: "900",
      marginBottom: 10,
      marginTop: 15,
    },
    planTypeRow: {
      flexDirection: "row",
      marginBottom: 20,
    },
    planTypeButton: {
      flex: 1,
      padding: 14,
      borderRadius: 7,
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: "center",
      marginRight: 8,
      backgroundColor: theme.input,
    },
    planTypeSelected: {
      backgroundColor: "#17345C",
      borderColor: "#087CFF",
    },
    planTypeText: {
      color: theme.muted,
      fontSize: 11,
      fontWeight: "900",
    },
    planTypeSelectedText: { color: "#FFFFFF" },
    reviewInput: {
      height: 75,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 7,
      paddingHorizontal: 13,
      color: theme.text,
      backgroundColor: theme.input,
      fontSize: 13,
    },
    approvalNotice: {
      backgroundColor: theme.input,
      borderRadius: 8,
      padding: 14,
      borderWidth: 1,
      borderColor: theme.border,
    },
    approvalNoticeTitle: {
      color: theme.accent,
      fontSize: 11,
      fontWeight: "900",
      marginBottom: 9,
    },
    approvalNoticeText: {
      color: theme.muted,
      fontSize: 11,
      lineHeight: 18,
    },
    disabledPublishButton: {
      backgroundColor: "#455064",
      padding: 16,
      borderRadius: 7,
      alignItems: "center",
      marginTop: 17,
      opacity: 0.65,
    },
    disabledPublishText: {
      color: "#FFFFFF",
      fontSize: 11,
      fontWeight: "900",
    },
    disabledHelp: {
      color: theme.muted,
      fontSize: 10,
      lineHeight: 16,
      textAlign: "center",
      marginTop: 10,
    },
    generatorButton: {
      backgroundColor: "#087CFF",
      padding: 16,
      borderRadius: 8,
      alignItems: "center",
      marginTop: 5,
    },
    generatorButtonText: {
      color: "#FFFFFF",
      fontSize: 11,
      fontWeight: "900",
    },
    reviewBackButton: {
      padding: 16,
      alignItems: "center",
      marginTop: 8,
    },
    reviewBackText: {
      color: theme.accent,
      fontSize: 11,
      fontWeight: "900",
    },

    /* MANAGE PLANS */
    manageContainer: {
      padding: 20,
      paddingBottom: 40,
    },
    planCountRow: {
      flexDirection: "row",
      marginBottom: 12,
    },
    planCountCard: {
      flex: 1,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 9,
      paddingVertical: 16,
      alignItems: "center",
      marginRight: 7,
    },
    planCountNumber: {
  color: theme.accent,
  fontSize: 23,
  fontWeight: "900",
},
planCountLabel: {
  color: theme.muted,
  fontSize: 8,
  fontWeight: "900",
  marginTop: 6,
},
filterRow: {
  flexDirection: "row",
  marginBottom: 20,
},
filterButton: {
  flex: 1,
  padding: 13,
  alignItems: "center",
  backgroundColor: theme.card,
  borderWidth: 1,
  borderColor: theme.border,
  borderRadius: 7,
  marginRight: 7,
},
filterSelected: {
  backgroundColor: "#166534",
  borderColor: "#4ADE80",
},
filterText: {
  color: theme.muted,
  fontSize: 10,
  fontWeight: "900",
},
filterSelectedText: {
  color: "#FFFFFF",
},
statusGuideCard: {
  backgroundColor: theme.card,
  borderWidth: 1,
  borderColor: theme.border,
  borderRadius: 10,
  padding: 16,
  marginBottom: 17,
},
    statusGuideTitle: {
      color: theme.text,
      fontSize: 11,
      fontWeight: "900",
      marginBottom: 15,
    },
    statusGuideRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 12,
    },
    statusGuideText: {
      color: theme.text,
      fontSize: 11,
      fontWeight: "800",
      width: 75,
    },
    statusGuideDescription: {
      color: theme.muted,
      fontSize: 10,
      flex: 1,
    },
    emptyPlanCard: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: theme.border,
      borderRadius: 11,
      padding: 25,
      alignItems: "center",
      marginBottom: 18,
    },
    emptyPlanIcon: {
      color: theme.accent,
      fontSize: 36,
      marginBottom: 12,
    },
    emptyPlanTitle: {
      color: theme.text,
      fontSize: 14,
      fontWeight: "900",
      marginBottom: 10,
    },
    emptyPlanText: {
      color: theme.muted,
      fontSize: 11,
      lineHeight: 19,
      textAlign: "center",
    },
    emptyPlanFilter: {
      color: theme.accent,
      fontSize: 9,
      fontWeight: "900",
      marginTop: 17,
    },

    /* STAGE 9 AI GENERATOR */
    generatorContainer: {
      padding: 20,
      paddingBottom: 40,
    },
    aiConnectionCard: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: "#24558A",
      borderRadius: 11,
      padding: 17,
      marginBottom: 18,
    },
    aiConnectionTop: {
      flexDirection: "row",
      alignItems: "center",
    },
    aiSparkle: {
      width: 43,
      height: 43,
      borderRadius: 10,
      backgroundColor: "#17345C",
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    aiSparkleText: {
      color: "#E9B949",
      fontSize: 26,
    },
    aiConnectionTitle: {
      color: theme.text,
      fontSize: 12,
      fontWeight: "900",
    },
    aiConnectionStatus: {
      color: "#E9B949",
      fontSize: 10,
      fontWeight: "900",
      marginTop: 5,
    },
    aiOfflineDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: "#EF5350",
    },
    aiConnectionDescription: {
      color: theme.muted,
      fontSize: 11,
      lineHeight: 18,
      marginTop: 14,
    },
    aiSectionCard: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 11,
      padding: 17,
      marginBottom: 17,
    },
    aiSectionHeading: {
      color: theme.accent,
      fontSize: 12,
      fontWeight: "900",
      letterSpacing: 0.8,
      marginBottom: 10,
    },
    aiNumberInput: {
      height: 52,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 7,
      paddingHorizontal: 14,
      color: theme.text,
      backgroundColor: theme.input,
      fontSize: 16,
      fontWeight: "800",
    },
    aiHelp: {
      color: theme.muted,
      fontSize: 10,
      lineHeight: 16,
      marginTop: 8,
    },
    prepareFieldsButton: {
      backgroundColor: "#087CFF",
      padding: 16,
      borderRadius: 8,
      alignItems: "center",
      marginTop: 18,
    },
    prepareFieldsButtonText: {
      color: "#FFFFFF",
      fontSize: 11,
      fontWeight: "900",
    },
    aiBodyText: {
      color: theme.muted,
      fontSize: 11,
      lineHeight: 18,
      marginBottom: 13,
    },
    aiFeatureBox: {
      backgroundColor: theme.input,
      borderRadius: 8,
      padding: 14,
      marginTop: 5,
    },
    aiFeatureTitle: {
      color: theme.text,
      fontSize: 10,
      fontWeight: "900",
      marginBottom: 9,
    },
    aiFeatureText: {
      color: theme.muted,
      fontSize: 11,
      lineHeight: 22,
    },
    aiGenerateButton: {
  backgroundColor: "#087CFF",
  borderWidth: 1,
  borderColor: "#087CFF",
  padding: 16,
  borderRadius: 8,
  alignItems: "center",
  marginTop: 17,
    },
    aiGenerateButtonText: {
      color: "#FFFFFF",
      fontSize: 11,
      fontWeight: "900",
    },
    aiSmallNote: {
      color: theme.muted,
      fontSize: 10,
      lineHeight: 16,
      textAlign: "center",
      marginTop: 10,
    },
    aiSelectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 14,
    },
    aiCountBadge: {
      minWidth: 35,
      height: 35,
      borderRadius: 18,
      backgroundColor: "#17345C",
      borderWidth: 1,
      borderColor: "#087CFF",
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 8,
    },
    aiCountBadgeText: {
      color: "#FFFFFF",
      fontWeight: "900",
      fontSize: 13,
    },
    aiEmptyBox: {
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: theme.border,
      backgroundColor: theme.input,
      borderRadius: 9,
      padding: 22,
      alignItems: "center",
    },
    aiEmptyIcon: {
      color: theme.accent,
      fontSize: 30,
      marginBottom: 10,
    },
    aiEmptyTitle: {
      color: theme.text,
      fontSize: 12,
      fontWeight: "900",
      marginBottom: 8,
    },
    aiEmptyText: {
      color: theme.muted,
      fontSize: 11,
      lineHeight: 18,
      textAlign: "center",
    },
    aiSelectionCard: {
      backgroundColor: theme.input,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 9,
      padding: 13,
      marginBottom: 13,
    },
    aiSelectionTitleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    aiSelectionTitle: {
      color: theme.text,
      fontSize: 11,
      fontWeight: "900",
    },
    removeSelectionButton: {
      padding: 7,
      borderRadius: 6,
      backgroundColor: "#421F27",
    },
    removeSelectionText: {
      color: "#FFAAAA",
      fontSize: 9,
      fontWeight: "900",
    },
    aiFieldInput: {
      minHeight: 47,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 7,
      paddingHorizontal: 11,
      color: theme.text,
      backgroundColor: theme.card,
      fontSize: 12,
    },
    aiAnalysisInput: {
      minHeight: 85,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 7,
      padding: 11,
      color: theme.text,
      backgroundColor: theme.card,
      fontSize: 12,
    },
    aiTwoColumnRow: {
      flexDirection: "row",
      justifyContent: "space-between",
    },
    aiHalfField: {
      width: "48%",
    },
    addSelectionButton: {
      borderWidth: 1,
      borderColor: "#087CFF",
      borderRadius: 8,
      padding: 15,
      alignItems: "center",
      marginTop: 5,
    },
    addSelectionText: {
      color: "#65B5FF",
      fontSize: 11,
      fontWeight: "900",
    },
    aiMessageBox: {
      padding: 12,
      borderRadius: 8,
      marginTop: 15,
      borderWidth: 1,
    },
    aiErrorBox: {
      backgroundColor: "#421F27",
      borderColor: "#EF5350",
    },
    aiSuccessBox: {
      backgroundColor: "#123B2E",
      borderColor: "#20B879",
    },
    aiInfoBox: {
      backgroundColor: "#122D4D",
      borderColor: "#24558A",
    },
    aiMessageText: {
      color: theme.text,
      fontSize: 11,
      lineHeight: 18,
      textAlign: "center",
    },
    aiResetButton: {
      padding: 15,
      alignItems: "center",
      marginTop: 8,
    },
    aiResetText: {
      color: "#EF7777",
      fontSize: 10,
      fontWeight: "900",
    },

    /* STATISTICS */
    statsGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
      marginBottom: 15,
    },
    statsCard: {
      width: "48%",
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 10,
      padding: 17,
      marginBottom: 12,
      alignItems: "center",
    },
    statsNumber: {
      color: theme.accent,
      fontSize: 27,
      fontWeight: "900",
    },
    statsLabel: {
      color: theme.muted,
      fontSize: 9,
      fontWeight: "900",
      textAlign: "center",
      marginTop: 8,
    },
    statsLargeCard: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 10,
      padding: 18,
      marginBottom: 20,
      alignItems: "center",
    },
    statsCardTitle: {
      color: theme.muted,
      fontSize: 11,
      fontWeight: "900",
    },
    statsRevenue: {
      color: theme.accent,
      fontSize: 30,
      fontWeight: "900",
      marginVertical: 12,
    },
    statsDescription: {
      color: theme.muted,
      fontSize: 10,
      lineHeight: 17,
      marginTop: 12,
      textAlign: "center",
    },
    paymentRow: {
      width: "100%",
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingVertical: 12,
    },
    paymentName: {
      color: theme.text,
      fontSize: 11,
      fontWeight: "900",
    },
    paymentValue: {
      color: theme.accent,
      fontSize: 13,
      fontWeight: "900",
    },
    statsDivider: {
      width: "100%",
      height: 1,
      backgroundColor: theme.border,
    },

    footer: {
      height: 50,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: theme.header,
      borderTopWidth: 1,
      borderTopColor: theme.border,
    },
    footerText: {
      color: theme.muted,
      fontSize: 11,
      fontWeight: "600",
    },
  });
