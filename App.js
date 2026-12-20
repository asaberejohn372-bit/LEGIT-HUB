
import React, { useState, useEffect } from "react";
import { supabase } from "./lib/supabase";
import * as Clipboard from "expo-clipboard";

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
} from "react-native";

export default function App() {
  // MAIN APP STATE
  const [menuOpen, setMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const [screen, setScreen] = useState("home");
  const [username, setUsername] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);

  // RESTORE LOGIN SESSION AND ADMIN STATUS
  useEffect(() => {
    let mounted = true;

    const loadUserSession = async (session) => {
      if (!mounted) return;

      if (!session) {
        setUsername("");
        setIsAdmin(false);
        return;
      }

      const user = session.user;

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
  
  // DATABASE PLAN MANAGEMENT STATE
  const [plans, setPlans] = useState([]);
    // PUBLIC PLANS
  const [publicPlans, setPublicPlans] = useState([]);
  const [expandedPlanId, setExpandedPlanId] = useState(null);
  const [publicPlanDetails, setPublicPlanDetails] = useState(null);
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

  const [planSelections, setPlanSelections] = useState([]);
  const [reviewSelections, setReviewSelections] = useState([]);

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
        header: "#0B1220",
        menu: "#101A2C",
        card: "#101A2C",
        text: "#FFFFFF",
        muted: "#A6B2C5",
        border: "#24344D",
        accent: "#E9B949",
        input: "#18243A",
      }
    : {
        background: "#F4F6FA",
        header: "#FFFFFF",
        menu: "#FFFFFF",
        card: "#FFFFFF",
        text: "#111827",
        muted: "#64748B",
        border: "#DCE3ED",
        accent: "#B8860B",
        input: "#F1F5F9",
      };

  const styles = createStyles(theme);

  const menuItems = ["Admin", "Create Account", "Login", "Support"];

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

  // STAGE 9: PREPARE FLEXIBLE SELECTION FIELDS
  const prepareAiSelections = () => {
    const count = Number(aiSelectionCount);

    if (!Number.isInteger(count) || count < 1 || count > 45) {
      setAiMessage("Enter a selection number between 1 and 45.");
      setAiMessageType("error");
      return;
    }

    const newSelections = Array.from({ length: count }, (_, index) => ({
      id: `${Date.now()}-${index}`,
      match: "",
      market: "",
      prediction: "",
      odds: "",
      confidence: "",
      analysis: "",
    }));

    setAiSelections(newSelections);
    setAiPrepared(true);
    setAiMessage(
      `${count} editable selection fields are ready. No predictions have been generated yet.`
    );
    setAiMessageType("success");
  };

  const updateAiSelection = (id, field, value) => {
    setAiSelections((previous) =>
      previous.map((selection) =>
        selection.id === id
          ? { ...selection, [field]: value }
          : selection
      )
    );
  };

  const removeAiSelection = (id) => {
    setAiSelections((previous) =>
      previous.filter((selection) => selection.id !== id)
    );
    setAiMessage("Selection removed.");
    setAiMessageType("success");
  };

  const addAiSelection = () => {
    if (aiSelections.length >= 45) {
      setAiMessage("You can prepare up to 45 selections at a time.");
      setAiMessageType("error");
      return;
    }

    setAiSelections((previous) => [
      ...previous,
      {
        id: `${Date.now()}-${Math.random()}`,
        match: "",
        market: "",
        prediction: "",
        odds: "",
        confidence: "",
        analysis: "",
      },
    ]);

    setAiSelectionCount(String(aiSelections.length + 1));
    setAiPrepared(true);
    setAiMessage("A new editable selection has been added.");
    setAiMessageType("success");
  };

  const requestAiGeneration = () => {
    setAiMessage(
      "AI is not connected yet. Your settings and selection fields are ready. Real match suggestions will appear after the AI service is integrated."
    );
    setAiMessageType("info");
  };

  const resetAiGenerator = () => {
    setAiSelections([]);
    setAiPrepared(false);
    setAiSelectionCount("10");
    setAiMessage("Generator fields have been cleared.");
    setAiMessageType("success");
  };

  const filters = ["All", "Free", "Paid"];
  
    // AUTOMATICALLY LOAD ADMIN DATA
  useEffect(() => {
    if (!isAdmin) return;

    if (screen === "managePlans" || screen === "reviewPlans") {
      loadPlans();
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
    // LOAD PUBLISHED PLANS FOR THE HOME SCREEN
  const loadPublicPlans = async () => {
    setPublicPlanLoading(true);
    setPublicPlanMessage("");

    try {
      const { data, error } = await supabase
        .from("plans")
        .select("id, title, plan_type, price, currency, status, created_at")
        .eq("status", "published")
        .order("created_at", { ascending: false });

      if (error) throw error;

      setPublicPlans(data || []);
    } catch (error) {
      setPublicPlanMessage(
        error.message || "Unable to load available plans."
      );
    } finally {
      setPublicPlanLoading(false);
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
      
        // COPY PLAN BOOKING CODE
  const copyPlanBookingCode = async (code) => {
    if (!code || !code.trim()) {
      setPublicPlanMessage("No booking code is available.");
      return;
    }

    try {
      await Clipboard.setStringAsync(code.trim());
      setPublicPlanMessage("Booking code copied successfully!");
    } catch (error) {
      setPublicPlanMessage("Unable to copy booking code.");
    }
  };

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
  
  // SAVE PLAN SELECTIONS TO SUPABASE
  const savePlanSelections = async (planId, selections) => {
    if (!planId) {
      throw new Error("Save the plan before saving its selections.");
    }

    if (!Array.isArray(selections) || selections.length < 1 || selections.length > 45) {
      throw new Error("A plan must contain between 1 and 45 selections.");
    }

    const formattedSelections = selections.map((item, index) => {
      const odds = Number(item.odds);

      if (!item.match?.trim() || !item.prediction?.trim()) {
        throw new Error(
          `Selection ${index + 1}: match and prediction are required.`
        );
      }

      if (!Number.isFinite(odds) || odds <= 1) {
        throw new Error(
          `Selection ${index + 1}: enter valid odds greater than 1.`
        );
      }

      return {
        match_name: item.match.trim(),
        market: item.market?.trim() || "",
        prediction: item.prediction.trim(),
        selection_odds: odds,
        confidence: item.confidence?.trim() || "",
        analysis: item.analysis?.trim() || "",
        sort_order: index + 1,
      };
    });

    const { data, error } = await supabase.rpc(
      "admin_save_plan_selections",
      {
        p_plan_id: planId,
        p_selections: formattedSelections,
      }
    );

    if (error) throw error;

    return data;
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

      setSelectedPlanId(data);
      setPlanStatus("published");

      setPlansMessage(
        "Plan and all selections published successfully!"
      );
      setPlansMessageType("success");

      await loadPlans();
      await loadStatistics();

    } catch (error) {
      setPlansMessage(
        error.message || "Unable to publish the plan."
      );
      setPlansMessageType("error");
    } finally {
      setPlansLoading(false);
    }
  };
  
      if (error) throw error;

      await savePlanSelections(planId, selectionsToSave);

      setSelectedPlanId(planId);
      setPlanStatus("published");

      setPlansMessage("Plan and selections published successfully!");
      setPlansMessageType("success");

      await loadPlans();
      await loadStatistics();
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

    setReviewPlanType(
      plan.plan_type === "free" ? "Free" : "Paid"
    );

    try {
      const { data, error } = await supabase.rpc("get_plan_access", {
        p_plan_id: plan.id,
      });

      if (error) throw error;

      setBookingCode(data?.booking_code || "");
      setPlanAccess(data);
    } catch (error) {
      setPlansMessage(error.message || "Unable to load plan details.");
      setPlansMessageType("error");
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
      <View style={styles.header}>
        <TouchableOpacity onPress={goHome}>
          <Text style={styles.logo} numberOfLines={1}>
            LEGIT <Text style={styles.gold}>HUB</Text>
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => setMenuOpen(!menuOpen)}
        >
          <Text style={styles.menuIcon}>{menuOpen ? "✕" : "☰"}</Text>
        </TouchableOpacity>
      </View>
{/* SIDE MENU */}
{menuOpen && (
  <View style={styles.menu}>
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
        handleLogout();
      }}
    >
      <Text style={styles.menuLink}>Logout</Text>
      <Text style={styles.arrow}>›</Text>
    </TouchableOpacity>
  </View>
)}
   
      {/* HOME */}
      {screen === "home" && (
        <ScrollView
          style={styles.homeScroll}
          contentContainerStyle={styles.homeContainer}
          showsVerticalScrollIndicator={false}
        >
          {/* WELCOME BANNER */}
          <View style={styles.homeWelcome}>
            <Text style={styles.homeBrand} numberOfLines={1}>
              LEGIT <Text style={styles.homeBrandGold}>HUB</Text>
            </Text>

            <View style={styles.homeAccentLine} />

            <Text style={styles.homeTagline}>
              NO GUESSWORK.
              {"\n"}
              JUST SMART PICKS.
            </Text>

            <Text style={styles.homeDescription}>
              Discover exciting football predictions, explore our available
              plans and unlock your next picks.
            </Text>

            <Text style={styles.homeResponsible}>
              PREDICT SMART. PLAY RESPONSIBLY.
            </Text>
          </View>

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

          {publicPlanLoading && !expandedPlanId && (
            <View style={styles.homeEmptyPlan}>
              <Text style={{ color: "#FFFFFF" }}>
                Loading available plans...
              </Text>
            </View>
          )}

          {/* FREE PLANS */}
          <View style={styles.homePlanSection}>
            <View style={styles.homePlanHeadingRow}>
              <View style={styles.freePlanIndicator} />
              <Text style={styles.freePlanHeading}>FREE PLANS</Text>
            </View>

            {publicPlans.filter(
              (plan) => plan.plan_type === "free"
            ).length === 0 ? (
              <View style={styles.homeEmptyPlan}>
                <Text style={styles.homeEmptyIcon}>▤</Text>
                <Text style={styles.homeEmptyTitle}>
                  NO FREE PLANS AVAILABLE
                </Text>
                <Text style={styles.homeEmptyDescription}>
                  Published free plans will appear here.
                </Text>
              </View>
            ) : (
              publicPlans
                .filter((plan) => plan.plan_type === "free")
                .map((plan) => (
                  <View
                    key={plan.id}
                    style={{
                      backgroundColor: "#111827",
                      borderWidth: 1,
                      borderColor: "#168BFF",
                      borderRadius: 12,
                      padding: 16,
                      marginBottom: 14,
                    }}
                  >
                    <Text style={{
                      color: "#FFFFFF",
                      fontSize: 17,
                      fontWeight: "bold",
                    }}>
                      {plan.title}
                    </Text>

                    <Text style={{
                      color: "#35D07F",
                      fontWeight: "bold",
                      marginTop: 8,
                    }}>
                      FREE PLAN
                    </Text>

                    <TouchableOpacity
                      onPress={() =>
                        expandedPlanId === plan.id
                          ? setExpandedPlanId(null)
                          : openPublicPlan(plan)
                      }
                      style={{
                        backgroundColor: "#20B76B",
                        padding: 13,
                        borderRadius: 8,
                        marginTop: 14,
                        alignItems: "center",
                      }}
                    >
                      <Text style={{
                        color: "#000000",
                        fontWeight: "bold",
                      }}>
                        {expandedPlanId === plan.id
                          ? "CLOSE PLAN"
                          : "VIEW FREE PLAN"}
                      </Text>
                    </TouchableOpacity>

                    {expandedPlanId === plan.id && (
                      <View style={{
                        marginTop: 16,
                        borderTopWidth: 1,
                        borderTopColor: "#34445C",
                        paddingTop: 14,
                      }}>
                        {publicPlanLoading ? (
                          <Text style={{ color: "#FFFFFF" }}>
                            Loading plan details...
                          </Text>
                        ) : publicPlanDetails?.locked ? (
                          <Text style={{ color: "#FF7777" }}>
                            This plan is currently locked.
                          </Text>
                        ) : publicPlanDetails ? (
                          <>
                            <Text style={{
                              color: "#35D07F",
                              fontWeight: "bold",
                              marginBottom: 8,
                            }}>
                              BOOKING CODE
                            </Text>

                            <Text style={{
                              color: "#FFFFFF",
                              fontSize: 16,
                              fontWeight: "bold",
                              marginBottom: 16,
                            }}>
                              {publicPlanDetails.booking_code || "No booking code available"}
                            </Text>
                              
<TouchableOpacity
  onPress={() =>
    copyPlanBookingCode(publicPlanDetails.booking_code)
  }
  style={{
    backgroundColor: "#20B76B",
    padding: 13,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 16,
  }}
>
  <Text style={{ color: "#000000", fontWeight: "bold" }}>
    COPY BOOKING CODE
  </Text>
</TouchableOpacity>

                            {(publicPlanDetails.selections || []).map(
                              (selection, index) => (
                                <View
                                  key={selection.id || index}
                                  style={{
                                    backgroundColor: "#1B2638",
                                    padding: 12,
                                    borderRadius: 8,
                                    marginBottom: 9,
                                  }}
                                >
                                  <Text style={{ color: "#FFFFFF", fontWeight: "bold" }}>
                                    {index + 1}. {selection.match_name}
                                  </Text>
                                  <Text style={{ color: "#AAB4C8", marginTop: 5 }}>
                                    Market: {selection.market || "N/A"}
                                  </Text>
                                  <Text style={{ color: "#FFFFFF", marginTop: 4 }}>
                                    Prediction: {selection.prediction}
                                  </Text>
                                  <Text style={{ color: "#35D07F", marginTop: 4 }}>
                                    Odds: {selection.selection_odds}
                                  </Text>
                                  <Text style={{ color: "#AAB4C8", marginTop: 4 }}>
                                    Status: {selection.match_status || "Pending"}
                                  </Text>
                                </View>
                              )
                            )}
                          </>
                        ) : (
                          <Text style={{ color: "#FF7777" }}>
                            {publicPlanMessage || "Unable to load plan details."}
                          </Text>
                        )}
                      </View>
                    )}
                  </View>
                ))
            )}
          </View>

          {/* PAID PLANS */}
          <View style={styles.homePlanSection}>
            <View style={styles.homePlanHeadingRow}>
              <View style={styles.paidPlanIndicator} />
              <Text style={styles.paidPlanHeading}>PAID PLANS</Text>
            </View>

            {publicPlans.filter(
              (plan) => plan.plan_type === "paid"
            ).length === 0 ? (
              <View style={styles.homeEmptyPlan}>
                <Text style={styles.homeEmptyIcon}>✦</Text>
                <Text style={styles.homeEmptyTitle}>
                  NO PAID PLANS AVAILABLE
                </Text>
                <Text style={styles.homeEmptyDescription}>
                  Published paid plans will appear here.
                </Text>
              </View>
            ) : (
              publicPlans
                .filter((plan) => plan.plan_type === "paid")
                .map((plan) => (
                  <View
                    key={plan.id}
                    style={{
                      backgroundColor: "#111827",
                      borderWidth: 1,
                      borderColor: "#168BFF",
                      borderRadius: 12,
                      padding: 16,
                      marginBottom: 14,
                    }}
                  >
                    <Text style={{
                      color: "#FFFFFF",
                      fontSize: 17,
                      fontWeight: "bold",
                    }}>
                      {plan.title}
                    </Text>

                    <Text style={{
                      color: "#FFD166",
                      fontWeight: "bold",
                      marginTop: 8,
                    }}>
                      GH₵{Number(plan.price).toFixed(2)}
                    </Text>

                    <TouchableOpacity
                      onPress={() =>
                        expandedPlanId === plan.id
                          ? setExpandedPlanId(null)
                          : openPublicPlan(plan)
                      }
                      style={{
                        backgroundColor: "#20B76B",
                        padding: 13,
                        borderRadius: 8,
                        marginTop: 14,
                        alignItems: "center",
                      }}
                    >
                      <Text style={{
                        color: "#000000",
                        fontWeight: "bold",
                      }}>
                        {expandedPlanId === plan.id
                          ? "CLOSE PLAN"
                          : "VIEW PAID PLAN"}
                      </Text>
                    </TouchableOpacity>

                    {expandedPlanId === plan.id && (
                      <View style={{
                        marginTop: 16,
                        borderTopWidth: 1,
                        borderTopColor: "#34445C",
                        paddingTop: 14,
                      }}>
                        {publicPlanLoading ? (
                          <Text style={{ color: "#FFFFFF" }}>
                            Loading plan details...
                          </Text>
                        ) : publicPlanDetails?.locked ? (
                          <>
                            <Text style={{ color: "#FFD166", fontWeight: "bold" }}>
                              THIS IS A PAID PLAN
                            </Text>
                            <Text style={{
                              color: "#AAB4C8",
                              marginTop: 8,
                            }}>
                              Unlock access to view the selections and booking code.
                            </Text>
                            <Text style={{
                              color: "#FFB36B",
                              marginTop: 10,
                            }}>
                              Secure payment and automatic unlocking are not connected yet.
                            </Text>
                          </>
                        ) : publicPlanDetails ? (
                          <>
                            <Text style={{
                              color: "#35D07F",
                              fontWeight: "bold",
                              marginBottom: 8,
                            }}>
                              BOOKING CODE
                            </Text>

                            <Text style={{
                              color: "#FFFFFF",
                              fontSize: 16,
                              fontWeight: "bold",
                              marginBottom: 16,
                            }}>
                              {publicPlanDetails.booking_code || "No booking code available"}
                            </Text>
                          <TouchableOpacity
  onPress={() =>
    copyPlanBookingCode(publicPlanDetails.booking_code)
  }
  style={{
    backgroundColor: "#20B76B",
    padding: 13,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 16,
  }}
>
  <Text style={{ color: "#000000", fontWeight: "bold" }}>
    COPY BOOKING CODE
  </Text>
</TouchableOpacity>

                            {(publicPlanDetails.selections || []).map(
                              (selection, index) => (
                                <View
                                  key={selection.id || index}
                                  style={{
                                    backgroundColor: "#1B2638",
                                    padding: 12,
                                    borderRadius: 8,
                                    marginBottom: 9,
                                  }}
                                >
                                  <Text style={{ color: "#FFFFFF", fontWeight: "bold" }}>
                                    {index + 1}. {selection.match_name}
                                  </Text>
                                  <Text style={{ color: "#AAB4C8", marginTop: 5 }}>
                                    Market: {selection.market || "N/A"}
                                  </Text>
                                  <Text style={{ color: "#FFFFFF", marginTop: 4 }}>
                                    Prediction: {selection.prediction}
                                  </Text>
                                  <Text style={{ color: "#35D07F", marginTop: 4 }}>
                                    Odds: {selection.selection_odds}
                                  </Text>
                                  <Text style={{ color: "#AAB4C8", marginTop: 4 }}>
                                    Status: {selection.match_status || "Pending"}
                                  </Text>
                                </View>
                              )
                            )}
                          </>
                        ) : (
                          <Text style={{ color: "#FF7777" }}>
                            {publicPlanMessage || "Unable to load plan details."}
                          </Text>
                        )}
                      </View>
                    )}
                  </View>
                ))
            )}
          </View>

          {/* REFRESH PLANS */}
          <TouchableOpacity
            onPress={loadPublicPlans}
            style={{
              backgroundColor: "#20B76B",
              padding: 14,
              borderRadius: 9,
              alignItems: "center",
              marginTop: 10,
              marginBottom: 20,
            }}
          >
            <Text style={{ color: "#000000", fontWeight: "bold" }}>
              REFRESH PLANS
            </Text>
          </TouchableOpacity>

          {/* RESPONSIBLE PLAY */}
          <View style={styles.homeBottomNote}>
            <Text style={styles.homeBottomTitle}>
              PLAY RESPONSIBLY
            </Text>
            <Text style={styles.homeBottomDescription}>
              Predictions are for informational purposes. Football results
              are uncertain. Only participate responsibly.
            </Text>
          </View>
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

      {/* ADMIN DASHBOARD */}
     {screen === "adminDashboard" && isAdmin && (
        <ScrollView contentContainerStyle={styles.dashboardContainer}>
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
              onPress={() => setScreen(item.screen)}
            >
              <View style={styles.dashboardCardIcon}>
                <Text style={styles.dashboardIconText}>{item.icon}</Text>
              </View>

              <View style={styles.dashboardCardContent}>
                <Text style={styles.dashboardCardTitle}>{item.title}</Text>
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

      {/* STAGE 9: AI PREDICTION GENERATOR */}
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
          <Text style={styles.reviewTitle}>AI PREDICTION GENERATOR</Text>
          <Text style={styles.reviewSubtitle}>
            Prepare your plan, choose the number of selections and review
            your match predictions before publishing.
          </Text>

          <View style={styles.aiConnectionCard}>
            <View style={styles.aiConnectionTop}>
              <View style={styles.aiSparkle}>
                <Text style={styles.aiSparkleText}>✦</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.aiConnectionTitle}>
                  AI PREDICTION ENGINE
                </Text>
                <Text style={styles.aiConnectionStatus}>
                  NOT CONNECTED YET
                </Text>
              </View>
              <View style={styles.aiOfflineDot} />
            </View>
            <Text style={styles.aiConnectionDescription}>
              The generator interface is ready. Real football fixtures,
              predictions, odds and analysis will be supplied when the AI
              service and football data API are connected.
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
              NUMBER OF MATCH SELECTIONS
            </Text>
            <TextInput
              style={styles.aiNumberInput}
              value={aiSelectionCount}
              onChangeText={setAiSelectionCount}
              keyboardType="number-pad"
              placeholder="Enter number of selections"
              placeholderTextColor={theme.muted}
            />
            <Text style={styles.aiHelp}>
              Choose any number from 1 to 45. You are not restricted to
              preset plan sizes.
            </Text>

            <TouchableOpacity
              style={styles.prepareFieldsButton}
              onPress={prepareAiSelections}
            >
              <Text style={styles.prepareFieldsButtonText}>
                PREPARE SELECTION FIELDS →
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.aiSectionCard}>
            <Text style={styles.aiSectionHeading}>
              02. GENERATE PREDICTIONS
            </Text>

            <Text style={styles.aiBodyText}>
              Once connected, AI will suggest real fixtures, markets,
              predictions, odds, confidence levels and short match analysis.
            </Text>

            <View style={styles.aiFeatureBox}>
              <Text style={styles.aiFeatureTitle}>AI WILL HELP WITH</Text>
              <Text style={styles.aiFeatureText}>
                ✓ Real upcoming football fixtures
              </Text>
              <Text style={styles.aiFeatureText}>
                ✓ Match markets and predictions
              </Text>
              <Text style={styles.aiFeatureText}>
                ✓ Suggested odds and confidence
              </Text>
              <Text style={styles.aiFeatureText}>
                ✓ Recent form and head-to-head analysis
              </Text>
              <Text style={styles.aiFeatureText}>
                ✓ Relevant team news when available
              </Text>
            </View>

            <TouchableOpacity
              style={styles.aiGenerateButton}
              onPress={requestAiGeneration}
            >
              <Text style={styles.aiGenerateButtonText}>
                ✦ GENERATE AI PREDICTIONS
              </Text>
            </TouchableOpacity>

            <Text style={styles.aiSmallNote}>
              This button will activate real AI generation after the AI
              service is connected.
            </Text>
          </View>

          <View style={styles.aiSectionCard}>
            <View style={styles.aiSelectionHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.aiSectionHeading}>
                  03. YOUR SELECTIONS
                </Text>
                <Text style={styles.aiBodyText}>
                  Edit the fields below or wait for AI suggestions after
                  integration.
                </Text>
              </View>
              <View style={styles.aiCountBadge}>
                <Text style={styles.aiCountBadgeText}>
                  {aiSelections.length}
                </Text>
              </View>
            </View>

            {!aiPrepared && (
              <View style={styles.aiEmptyBox}>
                <Text style={styles.aiEmptyIcon}>▤</Text>
                <Text style={styles.aiEmptyTitle}>
                  NO SELECTION FIELDS YET
                </Text>
                <Text style={styles.aiEmptyText}>
                  Choose your plan type and number of selections above,
                  then prepare your fields.
                </Text>
              </View>
            )}

            {aiPrepared && aiSelections.length === 0 && (
              <View style={styles.aiEmptyBox}>
                <Text style={styles.aiEmptyTitle}>
                  ALL SELECTIONS REMOVED
                </Text>
                <Text style={styles.aiEmptyText}>
                  Add a new selection when you are ready.
                </Text>
              </View>
            )}

            {aiSelections.map((selection, index) => (
              <View key={selection.id} style={styles.aiSelectionCard}>
                <View style={styles.aiSelectionTitleRow}>
                  <Text style={styles.aiSelectionTitle}>
                    SELECTION {index + 1}
                  </Text>
                  <TouchableOpacity
                    style={styles.removeSelectionButton}
                    onPress={() => removeAiSelection(selection.id)}
                  >
                    <Text style={styles.removeSelectionText}>REMOVE ✕</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.fieldLabel}>MATCH</Text>
                <TextInput
                  style={styles.aiFieldInput}
                  placeholder="e.g. Real Madrid vs Barcelona"
                  placeholderTextColor={theme.muted}
                  value={selection.match}
                  onChangeText={(value) =>
                    updateAiSelection(selection.id, "match", value)
                  }
                />

                <Text style={styles.fieldLabel}>MARKET</Text>
                <TextInput
                  style={styles.aiFieldInput}
                  placeholder="e.g. Match Result"
                  placeholderTextColor={theme.muted}
                  value={selection.market}
                  onChangeText={(value) =>
                    updateAiSelection(selection.id, "market", value)
                  }
                />

                <Text style={styles.fieldLabel}>PREDICTION</Text>
                <TextInput
                  style={styles.aiFieldInput}
                  placeholder="e.g. Home Win"
                  placeholderTextColor={theme.muted}
                  value={selection.prediction}
                  onChangeText={(value) =>
                    updateAiSelection(selection.id, "prediction", value)
                  }
                />

                <View style={styles.aiTwoColumnRow}>
                  <View style={styles.aiHalfField}>
                    <Text style={styles.fieldLabel}>ODDS</Text>
                    <TextInput
                      style={styles.aiFieldInput}
                      placeholder="e.g. 1.85"
                      placeholderTextColor={theme.muted}
                      value={selection.odds}
                      onChangeText={(value) =>
                        updateAiSelection(selection.id, "odds", value)
                      }
                      keyboardType="decimal-pad"
                    />
                  </View>

                  <View style={styles.aiHalfField}>
                    <Text style={styles.fieldLabel}>CONFIDENCE</Text>
                    <TextInput
                      style={styles.aiFieldInput}
                      placeholder="e.g. 75%"
                      placeholderTextColor={theme.muted}
                      value={selection.confidence}
                      onChangeText={(value) =>
                        updateAiSelection(selection.id, "confidence", value)
                      }
                    />
                  </View>
                </View>

                <Text style={styles.fieldLabel}>MATCH ANALYSIS</Text>
                <TextInput
                  style={styles.aiAnalysisInput}
                  placeholder="Add analysis or leave blank for AI suggestions later..."
                  placeholderTextColor={theme.muted}
                  value={selection.analysis}
                  onChangeText={(value) =>
                    updateAiSelection(selection.id, "analysis", value)
                  }
                  multiline
                  textAlignVertical="top"
                />
              </View>
            ))}

            {aiPrepared && (
              <TouchableOpacity
                style={styles.addSelectionButton}
                onPress={addAiSelection}
              >
                <Text style={styles.addSelectionText}>
                  + ADD ANOTHER SELECTION
                </Text>
              </TouchableOpacity>
            )}

            {aiMessage !== "" && (
              <View
                style={[
                  styles.aiMessageBox,
                  aiMessageType === "error"
                    ? styles.aiErrorBox
                    : aiMessageType === "success"
                    ? styles.aiSuccessBox
                    : styles.aiInfoBox,
                ]}
              >
                <Text style={styles.aiMessageText}>{aiMessage}</Text>
              </View>
            )}
          </View>

          <View style={styles.aiSectionCard}>
            <Text style={styles.aiSectionHeading}>
              04. NEXT STEP
            </Text>
            <Text style={styles.aiBodyText}>
              After real AI generation is connected, you will be able to
              review the suggestions, edit or remove selections, and send
              your chosen selections to Review & Publish.
            </Text>

            <TouchableOpacity
              style={styles.generatorButton}
              onPress={() => setScreen("reviewPlans")}
            >
              <Text style={styles.generatorButtonText}>
                GO TO REVIEW & PUBLISH →
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.aiResetButton}
              onPress={resetAiGenerator}
            >
              <Text style={styles.aiResetText}>CLEAR GENERATOR FIELDS</Text>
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

                  <TouchableOpacity
                    style={styles.generatorButton}
                    onPress={() => editPlan(plan)}
                  >
                    <Text style={styles.generatorButtonText}>
                      EDIT THIS PLAN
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
      {screen === "reviewPlans" && (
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

                <Text style={styles.fieldLabel}>MARKET</Text>
                <TextInput
                  style={styles.reviewInput}
                  placeholder="Enter market"
                  placeholderTextColor={theme.muted}
                  value={item.market || ""}
                  onChangeText={(value) => {
                    const base = reviewSelections.length > 0
                      ? reviewSelections
                      : aiSelections;

                    setReviewSelections(
                      base.map((selection, i) =>
                        i === index
                          ? { ...selection, market: value }
                          : selection
                      )
                    );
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

                <Text style={styles.fieldLabel}>ODDS</Text>
                <TextInput
                  style={styles.reviewInput}
                  placeholder="Enter odds"
                  placeholderTextColor={theme.muted}
                  keyboardType="decimal-pad"
                  value={String(item.odds ?? "")}
                  onChangeText={(value) => {
                    const base = reviewSelections.length > 0
                      ? reviewSelections
                      : aiSelections;

                    setReviewSelections(
                      base.map((selection, i) =>
                        i === index
                          ? { ...selection, odds: value }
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
                      market: "",
                      prediction: "",
                      odds: "",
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
        <ScrollView contentContainerStyle={styles.sectionPage}>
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

      {/* FOOTER */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>LEGIT HUB © 2026</Text>
      </View>
    </SafeAreaView>
  );
}

const createStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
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
      bottom: 50,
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
      backgroundColor: "#0D1C32",
      borderWidth: 1,
      borderColor: "#24558A",
      borderRadius: 14,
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
    homeBrandGold: { color: "#E9B949" },
    homeAccentLine: {
      width: 65,
      height: 3,
      backgroundColor: "#087CFF",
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
      color: "#C5D3E6",
      fontSize: 12,
      lineHeight: 20,
      textAlign: "center",
      marginTop: 15,
    },
    homeResponsible: {
      color: "#E9B949",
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
      backgroundColor: "#17345C",
      borderColor: "#087CFF",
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
      backgroundColor: "#20B879",
      marginRight: 10,
    },
    paidPlanIndicator: {
      width: 4,
      height: 22,
      borderRadius: 3,
      backgroundColor: "#E9B949",
      marginRight: 10,
    },
    freePlanHeading: {
      color: "#20B879",
      fontSize: 16,
      fontWeight: "900",
      letterSpacing: 1,
    },
    paidPlanHeading: {
      color: "#E9B949",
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
      backgroundColor: theme.accent,
      padding: 16,
      borderRadius: 7,
      alignItems: "center",
      marginTop: 22,
    },
    previewButtonText: {
      color: "#101827",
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
      height: 50,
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
      backgroundColor: "#17345C",
      borderColor: "#087CFF",
    },
    filterText: {
      color: theme.muted,
      fontSize: 10,
      fontWeight: "900",
    },
    filterSelectedText: { color: "#FFFFFF" },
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
      backgroundColor: "#17345C",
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
