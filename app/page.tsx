"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Plus,
  Edit2,
  Trash2,
  RotateCw,
  Moon,
  Check,
  ChevronLeft,
  ChevronRight,
  X,
  Search,
  BookOpen,
  Award,
  AlertCircle,
  Folder,
  SlidersHorizontal,
  Flame,
  LayoutGrid
} from "lucide-react";

// Matches the DB structure from backend
interface Flashcard {
  id: number;
  front: string;
  back: string;
  category: string;
  difficulty: "Easy" | "Medium" | "Hard";
  created_at: string;
  updated_at: string;
}

export default function FlashcardDashboard() {
  // State variables
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Active study states
  const [activeTab, setActiveTab] = useState<"study" | "create">("study");
  const [studyIndex, setStudyIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [masteredIds, setMasteredIds] = useState<number[]>([]);

  // Filter and display states
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("All");

  // Form management states (Create/Edit)
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingCard, setEditingCard] = useState<Flashcard | null>(null);
  const [formFront, setFormFront] = useState<string>("");
  const [formBack, setFormBack] = useState<string>("");
  const [formCategory, setFormCategory] = useState<string>("");
  const [formDifficulty, setFormDifficulty] = useState<"Easy" | "Medium" | "Hard">("Easy");
  const [formError, setFormError] = useState<string | null>(null);

  // Delete Confirmation Dialog state
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);

  // Fetch All Cards from API
  const fetchCards = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/cards");
      const result = await res.json();
      if (result.success) {
        setCards(result.data);
        setErrorMsg(null);
      } else {
        setErrorMsg(result.error || "Failed to load flashcards.");
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg("An unexpected connection error occurred when communicating with the server.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchCards();
  }, []);

  // Compute Categories from existing cards
  const categoriesList = ["All", ...Array.from(new Set(cards.map((c) => c.category)))];

  // Filtered lists for the directory below (always show all cards, filtered only by user query)
  const filteredCards = cards.filter((card) => {
    const matchesSearch =
      card.front.toLowerCase().includes(searchQuery.toLowerCase()) ||
      card.back.toLowerCase().includes(searchQuery.toLowerCase()) ||
      card.category.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesSearch;
  });

  // Filtered subset specifically for the "Study Arena"
  const studyDeck = cards.filter((card) => {
    // Category & design filters also apply to study deck optionally
    const matchesCategory =
      selectedCategory === "All" || card.category === selectedCategory;
    const matchesDifficulty =
      selectedDifficulty === "All" || card.difficulty === selectedDifficulty;
    
    // Auto hide mastered cards so the user can easily focus on unmastered ones
    const isUnmastered = !masteredIds.includes(card.id);

    return matchesCategory && matchesDifficulty && isUnmastered;
  });

  // Ensure index remains in bound
  const currentStudyCard = studyDeck[studyIndex] || null;

  useEffect(() => {
    if (studyIndex >= studyDeck.length && studyDeck.length > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStudyIndex(studyDeck.length - 1);
    } else if (studyIndex < 0) {
      setStudyIndex(0);
    }
    setIsFlipped(false);
  }, [studyIndex, studyDeck.length]);

  // Restart the mastery for the active category (or all) to start studying again
  const handleRestartDeck = () => {
    if (selectedCategory === "All") {
      setMasteredIds([]);
    } else {
      // Unmaster only cards in this specific category
      const cardsInThisCategory = cards.filter((c) => c.category === selectedCategory);
      const cardIdsInThisCategory = cardsInThisCategory.map((c) => c.id);
      setMasteredIds((prev) => prev.filter((id) => !cardIdsInThisCategory.includes(id)));
    }
    setStudyIndex(0);
    setIsFlipped(false);
  };

  // Handle Form Submission (Create or Update)
  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formFront.trim()) {
      setFormError("Front text (Question) is required.");
      return;
    }
    if (!formBack.trim()) {
      setFormError("Back text (Answer/Definition) is required.");
      return;
    }
    if (!formCategory.trim()) {
      setFormError("A category name is required.");
      return;
    }

    const payload = {
      front: formFront.trim(),
      back: formBack.trim(),
      category: formCategory.trim(),
      difficulty: formDifficulty,
    };

    try {
      let response;
      if (editingCard) {
        // UPDATE API call
        response = await fetch(`/api/cards/${editingCard.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        // CREATE API call
        response = await fetch("/api/cards", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      const resUpdate = await response.json();
      if (resUpdate.success) {
        // Update local memory state without reload
        if (editingCard) {
          setCards(prev => prev.map(c => c.id === editingCard.id ? resUpdate.data : c));
        } else {
          setCards(prev => [...prev, resUpdate.data]);
        }
        
        // Reset form variables
        setFormFront("");
        setFormBack("");
        setFormCategory("");
        setFormDifficulty("Easy");
        setEditingCard(null);
        setIsFormOpen(false);
      } else {
        setFormError(resUpdate.error || "Save action failed on database layer.");
      }
    } catch {
      setFormError("Failed to deliver update to the RESTful backend.");
    }
  };

  // Open form for Creating a new Card
  const openCreateForm = () => {
    setEditingCard(null);
    setFormFront("");
    setFormBack("");
    setFormCategory("");
    setFormDifficulty("Easy");
    setFormError(null);
    setIsFormOpen(true);
  };

  // Open form to edit an existing Card
  const openEditForm = (card: Flashcard) => {
    setEditingCard(card);
    setFormFront(card.front);
    setFormBack(card.back);
    setFormCategory(card.category);
    setFormDifficulty(card.difficulty);
    setFormError(null);
    setIsFormOpen(true);
  };

  // Delete Action triggered
  const handleDeleteCard = async (id: number) => {
    try {
      const response = await fetch(`/api/cards/${id}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (result.success) {
        // Clear from local states
        setCards(prev => prev.filter(c => c.id !== id));
        setMasteredIds(prev => prev.filter(mid => mid !== id));
        
        // Reset confirmation
        setDeleteConfirmId(null);
        
        // Reset study index bounds
        if (studyIndex >= studyDeck.length - 1 && studyIndex > 0) {
          setStudyIndex(prev => prev - 1);
        }
      } else {
        alert(result.error || "Failed to remove flashcard from DB.");
      }
    } catch {
      alert("Error sending delete instruction to server.");
    }
  };

  // Toggle master state
  const toggleMastered = (id: number) => {
    if (masteredIds.includes(id)) {
      setMasteredIds(prev => prev.filter(currId => currId !== id));
    } else {
      setMasteredIds(prev => [...prev, id]);
      // Since we now always hide mastered cards, let the screen clean up neatly and index correctly
      if (studyDeck.length > 1) {
        setTimeout(() => {
          if (studyIndex >= studyDeck.length - 1) {
            setStudyIndex(0);
          }
        }, 150);
      }
    }
  };

  return (
    <div id="app-root" className="min-h-screen bg-[#0A0B0E] text-[#F3F4F6] font-sans antialiased relative selection:bg-indigo-600 selection:text-white">
      {/* Absolute ambient light aura from the Sophisticated Dark spec */}
      <div id="ambient-radial-aura" className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(99,102,241,0.06),transparent_68%)] pointer-events-none" />

      {/* Lumina / AstigCards Header */}
      <header id="app-header" className="h-16 border-b border-glass flex items-center justify-between px-6 sm:px-8 bg-[#0D0E12] z-50 relative">
        <div id="logo-block" className="flex items-center gap-3">
          <div id="logo-badge" className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center font-bold text-white shadow-md shadow-indigo-600/20">
            A
          </div>
          <span id="logo-text" className="text-lg sm:text-xl font-semibold tracking-tight text-white">
            Astig<span className="text-indigo-400 font-mono">Cards</span>
          </span>
        </div>
      </header>

      {/* Main Workspace Frame */}
      <main id="main-content-layout" className="relative z-10 max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        
        {/* Loader block */}
        {isLoading && cards.length === 0 ? (
          <div id="loading-fallback" className="flex flex-col items-center justify-center py-32 space-y-4">
            <div id="loading-spinner" className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <p id="loading-caption" className="text-xs text-gray-400 font-mono tracking-widest">LOADING FLASHCARD DATASET...</p>
          </div>
        ) : errorMsg ? (
          <div id="loading-error-block" className="max-w-md mx-auto my-16 bg-[#14151C] border border-glass p-8 rounded-3xl text-center shadow-xl">
            <div id="alert-frame" className="w-12 h-12 rounded-full bg-red-950/40 border border-red-900/40 text-red-400 flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h3 id="error-header-title" className="text-base font-semibold text-white mb-2">Sync Connection Failed</h3>
            <p id="error-header-caption" className="text-xs text-gray-400 mb-6 leading-relaxed">{errorMsg}</p>
            <button
              id="btn-error-retry"
              onClick={fetchCards}
              className="w-full bg-indigo-600 hover:bg-indigo-505 text-white py-2.5 rounded-xl text-xs font-semibold tracking-wider transition-all"
            >
              Retry Connection
            </button>
          </div>
        ) : (
          <div>
            {/* Elegant Tab Selector below Header but above page content */}
            <div id="deck-tabs-navigation" className="flex justify-center mb-8 border-b border-white/5 pb-4">
              <div className="flex bg-[#0D0E12] border border-glass p-1 rounded-2xl shadow-inner">
                <button
                  id="tab-study-selector"
                  onClick={() => {
                    setActiveTab("study");
                    setSearchQuery("");
                  }}
                  className={`px-6 py-2.5 rounded-xl text-xs font-semibold tracking-wider transition-all flex items-center gap-2 cursor-pointer ${
                    activeTab === "study"
                      ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20 font-bold"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Select & Study Decks</span>
                </button>
                <button
                  id="tab-create-selector"
                  onClick={() => {
                    setActiveTab("create");
                    setSearchQuery("");
                  }}
                  className={`px-6 py-2.5 rounded-xl text-xs font-semibold tracking-wider transition-all flex items-center gap-2 cursor-pointer ${
                    activeTab === "create"
                      ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20 font-bold"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Cards Mode</span>
                </button>
              </div>
            </div>

            {/* TAB 1: SELECT DECK & STUDY */}
            {activeTab === "study" && (
              <div id="dashboard-grid-container-study" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-fade-in">
                
                {/* COLUMN 1: LEFT SIDEBAR (Category Decks Selector) */}
                <aside id="left-sidebar-panel" className="lg:col-span-4 space-y-6">
                  <div id="decks-selection-container" className="bg-[#0D0E12] border border-glass rounded-3xl p-6 shadow-sm">
                    <h2 id="decks-sidebar-title" className="text-xs uppercase tracking-widest text-gray-500 font-bold mb-4 flex items-center justify-between">
                      <span>Select Study Deck</span>
                      <Folder className="w-4 h-4 text-gray-400" />
                    </h2>
                    <p className="text-[11px] text-gray-500 mb-4 font-mono leading-relaxed">
                      Choose a category deck to load the unmastered questions into your interactive study stack.
                    </p>
                    
                    <div id="decks-sidebar-list" className="space-y-2 max-h-[350px] overflow-y-auto pr-1 custom-scrollbar scrollbar-thin">
                      {categoriesList.map((cat) => {
                        const count = cat === "All" ? cards.length : cards.filter((c) => c.category === cat).length;
                        const isSelected = selectedCategory === cat;
                        return (
                          <div
                            key={cat}
                            id={`btn-sidebar-category-${cat}`}
                            onClick={() => {
                              setSelectedCategory(cat);
                              setStudyIndex(0);
                              setIsFlipped(false);
                            }}
                            className={`p-3.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                              isSelected
                                ? "bg-indigo-600/10 border-indigo-500/30 text-indigo-300"
                                : "border-transparent hover:bg-white/5 hover:border-glass text-gray-400 hover:text-white"
                            }`}
                          >
                            <span className="text-xs font-semibold truncate max-w-[150px]">
                              {cat}
                            </span>
                            <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-mono font-medium ${
                              isSelected ? "bg-indigo-500/30 text-indigo-200" : "bg-white/5 text-gray-400"
                            }`}>
                              {count}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </aside>

                {/* COLUMN 2: CENTER ACTIVE STUDY CARD */}
                <section id="center-active-arena-panel" className="lg:col-span-8 space-y-8">
                  <div id="arena-heading-stripe" className="flex items-center justify-between">
                    <div>
                      <h2 id="section-arena-title" className="text-md font-semibold tracking-wider text-white">ACTIVE STUDY DECK</h2>
                      <p id="section-arena-subtitle" className="text-[11px] text-gray-400 font-mono">Category Filter: <span className="text-indigo-400">{selectedCategory}</span></p>
                    </div>
                    
                    <div id="arena-scope-indicator" className="text-xs bg-indigo-505/10 border border-indigo-500/20 text-indigo-400 px-3 py-1 rounded-full font-mono font-medium">
                      {studyDeck.length} {studyDeck.length === 1 ? "card" : "cards"} left
                    </div>
                  </div>

                  <div id="flashcard-arena-viewport" className="bg-[#0D0E12] border border-glass rounded-[32px] p-6 sm:p-8 relative shadow-2xl overflow-hidden">
                    <div id="card-inner-light" className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.03),transparent_50%)] pointer-events-none" />

                    {studyDeck.length === 0 ? (
                      <div id="empty-study-viewport" className="py-20 text-center flex flex-col items-center justify-center space-y-5 relative z-10">
                        <div id="empty-shield-icon" className="w-12 h-12 rounded-full bg-indigo-950/40 border border-indigo-900/30 flex items-center justify-center text-indigo-400 mx-auto">
                          <Award className="w-6 h-6 text-indigo-400" />
                        </div>
                        <div>
                          <h4 id="empty-deck-title" className="text-sm font-semibold text-white">Deck Completed!</h4>
                          <p id="empty-deck-desc" className="text-xs text-gray-400 max-w-xs mx-auto mt-1 leading-relaxed">
                            All cards in this deck have been successfully mastered. Excellent study session!
                          </p>
                        </div>
                        <button
                          id="btn-arena-reset-mastery"
                          onClick={handleRestartDeck}
                          className="text-xs bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 rounded-xl text-white font-semibold transition duration-200 border border-indigo-500/20 hover:shadow-lg hover:shadow-indigo-500/10 cursor-pointer"
                        >
                          Restart Deck & Learn Again
                        </button>
                      </div>
                    ) : (
                      currentStudyCard && (
                        <div id="active-study-card-content" className="space-y-6 relative z-10">
                          
                          <div id="arena-indicators" className="flex items-center justify-between text-xs text-gray-500 font-medium font-mono">
                            <span id="label-card-counter">
                              CARD {studyIndex + 1} OF {studyDeck.length}
                            </span>
                            
                            <div id="status-indicators-subrow" className="flex items-center gap-2">
                              <span id="active-card-category-indicator" className="text-[10px] text-indigo-400 uppercase tracking-wider bg-indigo-500/10 px-2 py-0.5 rounded font-semibold">
                                {currentStudyCard.category}
                              </span>
                              <span id="active-card-level-indicator" className={`text-[10px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded ${
                                currentStudyCard.difficulty === "Easy" ? "text-emerald-400 bg-emerald-500/10" :
                                currentStudyCard.difficulty === "Medium" ? "text-amber-400 bg-amber-500/10" : "text-rose-400 bg-rose-500/10"
                              }`}>
                                {currentStudyCard.difficulty}
                              </span>
                            </div>
                          </div>

                          {/* 3D INTERACTIVE FLIP CARD CONTAINER */}
                          <div
                            id={`study-card-arena-flipper-wrapper-${currentStudyCard.id}`}
                            onClick={() => setIsFlipped(!isFlipped)}
                            className="h-80 w-full perspective-1000 cursor-pointer group"
                          >
                            <div
                              id="3d-card-stage-rotation"
                              className={`relative h-full w-full duration-500 preserve-3d transition-transform ${
                                isFlipped ? "rotate-y-180" : ""
                              }`}
                            >
                              <div
                                id="card-face-view-front"
                                className="absolute inset-0 h-full w-full rounded-2xl card-gradient border border-glass shadow-2xl p-8 flex flex-col justify-between backface-hidden"
                              >
                                <span id="card-front-title-side" className="text-[9px] text-gray-500 uppercase tracking-widest font-mono">FRONT (QUESTION)</span>
                                
                                <div id="card-front-main-body" className="flex-grow flex items-center justify-center text-center">
                                  <h1 id="front-question-text" className="text-xl sm:text-2xl font-semibold leading-relaxed text-gray-100 px-2 font-serif select-none italic group-hover:text-amber-200 transition-colors duration-200">
                                    {currentStudyCard.front}
                                  </h1>
                                </div>
                                
                                <div id="card-front-footer-hint" className="flex justify-between items-center text-[10px] text-gray-500 font-mono">
                                  <span>Click card surface to flip & reveal</span>
                                  <RotateCw className="w-3.5 h-3.5 text-indigo-400" />
                                </div>
                              </div>

                              <div
                                id="card-face-view-back"
                                className="absolute inset-0 h-full w-full rounded-2xl bg-[#0F111A] border-2 border-indigo-950 shadow-2xl p-8 flex flex-col justify-between backface-hidden rotate-y-180"
                              >
                                <span id="card-back-title-side" className="text-[9px] text-indigo-400 uppercase tracking-widest font-mono">BACK (ANSWER)</span>
                                
                                <div id="card-back-main-body" className="flex-grow flex items-center justify-center text-center overflow-y-auto max-h-[160px] custom-scrollbar scrollbar-thin px-2 py-1">
                                  <p id="back-answer-text" className="text-sm sm:text-base text-gray-300 font-light leading-relaxed whitespace-pre-line">
                                    {currentStudyCard.back}
                                  </p>
                                </div>
                                
                                <div id="card-back-footer-hint" className="flex justify-between items-center text-[10px] text-gray-500 font-mono">
                                  <span>Click card to return to question</span>
                                  <RotateCw className="w-3.5 h-3.5 text-indigo-400" />
                                </div>
                              </div>
                            </div>
                          </div>

                          <div id="arena-interactive-actions" className="flex items-center gap-4 justify-between pt-2">
                            <button
                              id="btn-arena-prev-action"
                              onClick={(e) => {
                                e.stopPropagation();
                                setIsFlipped(false);
                                setStudyIndex(prev => (prev === 0 ? studyDeck.length - 1 : prev - 1));
                              }}
                              disabled={studyDeck.length <= 1}
                              className="w-12 h-12 rounded-full border border-glass flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/5 transition-all disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                              title="Previous Flashcard"
                            >
                              <ChevronLeft className="w-5 h-5" />
                            </button>

                            <button
                              id="btn-arena-flip-main-action"
                              onClick={(e) => {
                                e.stopPropagation();
                                setIsFlipped(!isFlipped);
                              }}
                              className="flex-1 h-14 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-bold text-base neon-shadow transition-all transform active:scale-95 flex items-center justify-center gap-2 tracking-wider cursor-pointer font-semibold"
                            >
                              <RotateCw className="w-4 h-4" />
                              <span>Flip Card</span>
                            </button>

                            <button
                              id="btn-arena-next-action"
                              onClick={(e) => {
                                e.stopPropagation();
                                setIsFlipped(false);
                                setStudyIndex(prev => (prev === studyDeck.length - 1 ? 0 : prev + 1));
                              }}
                              disabled={studyDeck.length <= 1}
                              className="w-12 h-12 rounded-full border border-glass flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/5 transition-all disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                              title="Next Flashcard"
                            >
                              <ChevronRight className="w-5 h-5" />
                            </button>
                          </div>

                          <div id="arena-bottom-status-glass-bar" className="h-14 border border-glass glass-panel rounded-2xl flex items-center justify-around px-4 mt-2">
                            <button
                              id="btn-arena-fast-delete"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteConfirmId(currentStudyCard.id);
                              }}
                              className="text-xs font-semibold px-4 py-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-all cursor-pointer"
                            >
                              Delete Card
                            </button>
                            
                            <div id="glass-bar-separator" className="w-px h-4 bg-white/10" />
                            
                            <button
                              id="btn-arena-fast-master"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleMastered(currentStudyCard.id);
                              }}
                              className={`text-xs font-semibold px-4 py-1.5 rounded-lg border transition-all cursor-pointer ${
                                masteredIds.includes(currentStudyCard.id)
                                  ? "bg-[#101017] text-indigo-400 border-indigo-500/30 shadow-lg shadow-indigo-500/5"
                                  : "border-glass text-gray-400 hover:text-white"
                              }`}
                            >
                              {masteredIds.includes(currentStudyCard.id) ? "✓ Mastered" : "Mark Mastered"}
                            </button>
                          </div>

                        </div>
                      )
                    )}
                  </div>
                </section>
              </div>
            )}

            {/* TAB 2: CREATE MODE & CATOLGY REGISTRY */}
            {activeTab === "create" && (
              <div id="dashboard-grid-container-create" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-fade-in">
                
                {/* COLUMN 1: NEW CARD FORMS */}
                <div className="lg:col-span-4 bg-[#0D0E12] border border-glass rounded-[32px] p-6 shadow-xl space-y-6">
                  <div>
                    <h3 id="quick-create-title" className="text-base font-semibold text-white flex items-center gap-2">
                      <Plus className="w-5 h-5 text-indigo-400" />
                      <span>Create New Flashcard</span>
                    </h3>
                    <p className="text-xs text-gray-400 mt-1">
                      Quickly append a new question-answer pair onto your local flashcard registry.
                    </p>
                  </div>

                  <form
                    id="quick-sidebar-form-tab"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!formFront.trim() || !formBack.trim() || !formCategory.trim()) {
                        alert("Please fill out all search forms (Question, Answer, Category) before saving.");
                        return;
                      }
                      const payload = {
                        front: formFront.trim(),
                        back: formBack.trim(),
                        category: formCategory.trim(),
                        difficulty: formDifficulty,
                      };
                      try {
                        const res = await fetch("/api/cards", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify(payload),
                        });
                        const rjson = await res.json();
                        if (rjson.success) {
                          setCards((prev) => [...prev, rjson.data]);
                          setFormFront("");
                          setFormBack("");
                          setFormCategory("");
                          setFormDifficulty("Easy");
                        } else {
                          alert(rjson.error);
                        }
                      } catch {
                        alert("Connection to backend server timed out.");
                      }
                    }}
                    className="space-y-4"
                  >
                    <div className="space-y-1.5">
                      <label id="quick-lbl-front" className="text-xs font-semibold text-gray-450 uppercase tracking-wider font-mono">Front (Question)</label>
                      <textarea
                        id="quick-input-front"
                        value={formFront}
                        onChange={(e) => setFormFront(e.target.value)}
                        placeholder="What is the question or key term?"
                        className="w-full bg-[#1C1D24] border border-glass rounded-xl p-3.5 text-xs text-gray-250 focus:outline-none focus:border-indigo-500 h-24 transition-all placeholder-gray-600 custom-scrollbar scrollbar-thin"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label id="quick-lbl-back" className="text-xs font-semibold text-gray-450 uppercase tracking-wider font-mono">Back (Answer / Definition)</label>
                      <textarea
                        id="quick-input-back"
                        value={formBack}
                        onChange={(e) => setFormBack(e.target.value)}
                        placeholder="What is the correct answer or detailed definition?"
                        className="w-full bg-[#1C1D24] border border-glass rounded-xl p-3.5 text-xs text-gray-250 focus:outline-none focus:border-indigo-500 h-28 transition-all placeholder-gray-600 custom-scrollbar scrollbar-thin"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label id="quick-lbl-category" className="text-xs font-semibold text-gray-450 uppercase tracking-wider font-mono">Category</label>
                        <input
                          id="quick-input-category"
                          type="text"
                          value={formCategory}
                          onChange={(e) => setFormCategory(e.target.value)}
                          placeholder="e.g. Sports, Science, Math"
                          className="w-full bg-[#1C1D24] border border-glass rounded-xl px-3.5 py-2.5 text-xs text-gray-250 focus:outline-none focus:border-indigo-500 transition-all placeholder-gray-600"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label id="quick-lbl-difficulty" className="text-xs font-semibold text-gray-450 uppercase tracking-wider font-mono">Difficulty</label>
                        <select
                          id="quick-input-difficulty"
                          value={formDifficulty}
                          onChange={(e) => setFormDifficulty(e.target.value as any)}
                          className="w-full bg-[#1C1D24] border border-glass rounded-xl px-3 py-2.5 text-xs text-gray-250 focus:outline-none focus:border-indigo-500 transition-all [&>option]:bg-[#1C1D24]"
                        >
                          <option value="Easy">Easy</option>
                          <option value="Medium">Medium</option>
                          <option value="Hard">Hard</option>
                        </select>
                      </div>
                    </div>

                    <button
                      type="submit"
                      id="btn-quick-create-submit"
                      className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl text-xs hover:shadow-lg hover:shadow-indigo-500/15 transition-all text-center flex items-center justify-center gap-2 cursor-pointer mt-2"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Create and Add Card</span>
                    </button>
                  </form>
                </div>

                {/* COLUMN 2: LIST REGISTRY SEARCH */}
                <div className="lg:col-span-8 space-y-6">
                  <div id="bottom-cards-catalog-area" className="space-y-4">
                    <div id="catalog-control-stripe" className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div>
                        <h3 id="catalog-main-title" className="text-base font-semibold tracking-widest text-white uppercase font-mono">Catalog Registry</h3>
                        <p id="catalog-main-subtitle" className="text-[11px] text-gray-500 font-mono">All registered flashcards: <strong className="text-gray-300 font-mono">{filteredCards.length}</strong></p>
                      </div>

                      <div id="catalog-search-container" className="relative w-full sm:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
                        <input
                          id="catalog-search-text-field"
                          type="text"
                          placeholder="Find flashcard..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full bg-[#0D0E12] border border-glass rounded-xl pl-9 pr-3 py-2.5 text-xs text-gray-200 placeholder-gray-600 focus:outline-none focus:border-indigo-500 transition-colors"
                        />
                      </div>
                    </div>

                    {filteredCards.length === 0 ? (
                      <div id="catalog-empty-block" className="py-16 bg-[#0D0E12] border border-glass rounded-[24px] text-center">
                        <p id="catalog-empty-caption" className="text-xs text-gray-500">No matches found for active query filters.</p>
                        <button
                          id="btn-catalog-reset-query"
                          onClick={() => { setSearchQuery(""); setSelectedCategory("All"); }}
                          className="text-xs text-indigo-400 hover:underline mt-2 font-mono"
                        >
                          Clear search queries
                        </button>
                      </div>
                    ) : (
                      <div id="catalog-responsive-grid" className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {filteredCards.map((card) => {
                          const isMastered = masteredIds.includes(card.id);
                          return (
                            <div
                              key={card.id}
                              id={`catalog-card-item-${card.id}`}
                              className={`bg-[#0D0E12] border rounded-2xl p-5 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 ${
                                isMastered ? "border-emerald-500/20 bg-emerald-950/5" : "border-glass hover:border-white/10"
                              }`}
                            >
                              <div id="catalog-card-item-top" className="flex justify-between items-start gap-2 mb-3">
                                <span className="text-[9px] font-mono tracking-wider font-semibold px-2 py-0.5 bg-[#14151C] text-gray-400 rounded">
                                  {card.category}
                                </span>
                                <span className={`text-[8px] tracking-wider uppercase font-extrabold px-1.5 py-0.5 rounded ${
                                  card.difficulty === "Easy" ? "bg-emerald-950 text-emerald-400" :
                                  card.difficulty === "Medium" ? "bg-amber-950 text-amber-400" : "bg-rose-950 text-rose-400"
                                }`}>
                                  {card.difficulty}
                                </span>
                              </div>

                              <p id={`catalog-card-item-front-${card.id}`} className="text-xs text-gray-200 font-medium leading-relaxed mb-4 line-clamp-3">
                                {card.front}
                              </p>

                              <div id="catalog-card-item-actions" className="flex items-center justify-between border-t border-white/5 pt-3 mt-1 gap-2">
                                <button
                                  id={`btn-catalog-item-fast-master-${card.id}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleMastered(card.id);
                                  }}
                                  className={`text-[10px] font-mono font-medium px-2 py-1 rounded transition-colors ${
                                    isMastered ? "text-emerald-400 bg-emerald-950/30" : "text-gray-500 hover:text-white"
                                  }`}
                                >
                                  {isMastered ? "✓ Mastered" : "Mark Mastered"}
                                </button>

                                <div id="catalog-actions-group" className="flex items-center gap-1">
                                  <button
                                    id={`btn-catalog-edit-${card.id}`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openEditForm(card);
                                    }}
                                    className="p-1.5 text-gray-500 hover:text-indigo-400 hover:bg-white/5 rounded transition cursor-pointer"
                                    title="Edit Card"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    id={`btn-catalog-delete-${card.id}`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setDeleteConfirmId(card.id);
                                    }}
                                    className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-white/5 rounded transition cursor-pointer"
                                    title="Delete Card"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

              </div>
            )}
          </div>
        )}

      </main>

      {/* POPUP PANEL 1: EDIT / CREATE DETAILED DIALOG MODAL */}
      <AnimatePresence>
        {isFormOpen && (
          <div id="modal-container-form" className="fixed inset-0 z-50 flex items-center justify-center p-4">
            
            {/* Dark background overlay */}
            <motion.div
              id="form-modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFormOpen(false)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-md"
            />

            {/* Inner modal card container */}
            <motion.div
              id="form-modal-body"
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="relative w-full max-w-xl bg-[#0D0E12] border border-glass rounded-3xl p-6 sm:p-8 shadow-2xl z-10 max-h-[90vh] overflow-y-auto custom-scrollbar scrollbar-thin"
            >
              
              <button
                id="btn-close-form-modal"
                onClick={() => setIsFormOpen(false)}
                className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/5 transition duration-150"
              >
                <X className="w-5 h-5" />
              </button>

              <div id="form-modal-header" className="mb-6">
                <h4 id="form-modal-title" className="text-base font-semibold text-white">
                  {editingCard ? "Edit Digital Flashcard" : "Create New Memorization Card"}
                </h4>
                <p id="form-modal-subtitle" className="text-xs text-slate-400 mt-1">
                  {editingCard ? "Modify specific front surface coordinates to update local database" : "Write a custom term definition pair for high-octane revision sprints"}
                </p>
              </div>

              <form id="flashcard-crud-form" onSubmit={handleSaveCard} className="space-y-5">
                
                {formError && (
                  <div id="form-error-banner" className="bg-rose-950/40 border border-rose-900/60 p-4 rounded-xl flex items-start space-x-2 text-xs text-rose-300">
                    <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Question Front */}
                <div id="form-group-front">
                  <label id="form-lbl-front" className="block text-xs font-semibold text-gray-400 uppercase tracking-wider font-mono mb-1.5">
                    Front Surface (Question / Term)
                  </label>
                  <textarea
                    id="form-input-front"
                    placeholder="e.g. What is the Big O search time in a Red-black balance binary tree?"
                    value={formFront}
                    onChange={(e) => setFormFront(e.target.value)}
                    rows={3}
                    className="w-full bg-[#1C1D24] border border-glass rounded-xl p-3.5 text-xs text-gray-200 focus:outline-none focus:border-indigo-500 transition placeholder-gray-600"
                  />
                </div>

                {/* Answer Back */}
                <div id="form-group-back">
                  <label id="form-lbl-back" className="block text-xs font-semibold text-gray-400 uppercase tracking-wider font-mono mb-1.5">
                    Back Surface (Answer / Definition)
                  </label>
                  <textarea
                    id="form-input-back"
                    placeholder="e.g. O(log n) because of automatic self-balancing node properties..."
                    value={formBack}
                    onChange={(e) => setFormBack(e.target.value)}
                    rows={4}
                    className="w-full bg-[#1C1D24] border border-glass rounded-xl p-3.5 text-xs text-gray-200 focus:outline-none focus:border-indigo-500 transition placeholder-gray-600"
                  />
                </div>

                {/* Category & Difficulty Rows */}
                <div id="form-meta-group" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  <div id="form-group-category">
                    <label id="form-lbl-category" className="block text-xs font-semibold text-gray-400 uppercase tracking-wider font-mono mb-1.5">
                      Category
                    </label>
                    <input
                      id="form-input-category"
                      type="text"
                      placeholder="e.g. React, Computer Science, Aviation"
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full bg-[#1C1D24] border border-glass rounded-xl px-3.5 py-2.5 text-xs text-gray-250 focus:outline-none focus:border-indigo-500 transition placeholder-gray-600"
                    />
                  </div>

                  <div id="form-group-difficulty">
                    <label id="form-lbl-difficulty" className="block text-xs font-semibold text-gray-400 uppercase tracking-wider font-mono mb-1.5">
                      Difficulty Level
                    </label>
                    <div id="form-difficulty-pills" className="grid grid-cols-3 gap-2">
                      {["Easy", "Medium", "Hard"].map((level) => (
                        <button
                          key={level}
                          type="button"
                          id={`btn-form-difficulty-level-${level}`}
                          onClick={() => setFormDifficulty(level as any)}
                          className={`py-2 text-[11px] rounded-xl font-medium transition ${
                            formDifficulty === level
                              ? level === "Easy"
                                ? "bg-emerald-950/40 text-emerald-400 border border-emerald-500/30"
                                : level === "Medium"
                                ? "bg-amber-950/40 text-amber-400 border border-amber-500/30"
                                : "bg-rose-950/40 text-rose-400 border border-rose-500/30"
                              : "bg-[#1C1D24] text-gray-500 border border-glass hover:text-gray-300"
                          }`}
                        >
                          {level}
                        </button>
                      ))}
                    </div>
                  </div>

                </div>

                {/* Form Buttons */}
                <div id="form-action-buttons" className="flex items-center justify-end space-x-3 pt-4 border-t border-glass">
                  <button
                    type="button"
                    id="btn-form-cancel"
                    onClick={() => setIsFormOpen(false)}
                    className="px-5 py-2.5 bg-[#1C1D24] hover:bg-white/5 text-gray-300 hover:text-white rounded-xl text-xs font-medium transition border border-glass"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    id="btn-form-submit-save"
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition cursor-pointer"
                  >
                    {editingCard ? "Save Changes" : "Create Card"}
                  </button>
                </div>

              </form>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* POPUP PANEL 2: DELETE CONFIRMATION DIALOG */}
      <AnimatePresence>
        {deleteConfirmId !== null && (
          <div id="modal-container-delete" className="fixed inset-0 z-50 flex items-center justify-center p-4">
            
            <motion.div
              id="delete-modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeleteConfirmId(null)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-md"
            />

            <motion.div
              id="delete-modal-body"
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="relative w-full max-w-md bg-[#0D0E12] border border-glass rounded-3xl p-6 sm:p-8 shadow-2xl z-10"
            >
              <div id="delete-alert-header" className="text-center space-y-3">
                <div id="delete-icon-frame" className="w-12 h-12 bg-red-950/30 border border-red-900/30 text-rose-400 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Trash2 className="w-5 h-5 text-red-400" />
                </div>
                <h4 id="delete-alert-title" className="text-base font-semibold text-white">Permanently Delete Flashcard?</h4>
                <p id="delete-alert-desc" className="text-xs text-gray-400 leading-relaxed">
                  Are you sure you want to permanently delete this card? This action is irreversible.
                </p>
              </div>

              <div id="delete-action-row" className="flex items-center space-x-3 mt-6">
                <button
                  id="btn-delete-cancel"
                  onClick={() => setDeleteConfirmId(null)}
                  className="flex-1 py-2.5 bg-[#1C1D24] hover:bg-white/5 border border-glass text-gray-300 hover:text-white rounded-xl transition text-xs font-semibold"
                >
                  No, Keep Card
                </button>
                <button
                  id="btn-delete-confirm-action"
                  onClick={() => handleDeleteCard(deleteConfirmId)}
                  className="flex-1 py-2.5 bg-red-950 hover:bg-red-650 text-red-200 hover:text-white border border-red-500/30 rounded-xl transition text-xs font-semibold"
                >
                  Yes, Delete Card
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Embedded UI Credit Statement */}
      <footer id="workspace-footer" className="text-center py-10 text-[10px] text-gray-600 font-mono select-none border-t border-glass mt-16 bg-[#0D0E12]">
        <p>© 2026 AstigCards. Under strict Sophisticated Dark design mandates. Built for night revision sessions.</p>
      </footer>

    </div>
  );
}
