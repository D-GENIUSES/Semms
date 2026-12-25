import type { LessonVideo } from "@semms/api";

/**
 * Editorially selected YouTube embeds, matched only to lessons where the linked
 * video covers the lesson's subject. Run scripts/check-lesson-videos.mjs on a
 * computer that can open YouTube to confirm that each one still plays.
 * These are reference links, never copied or downloaded video assets.
 * Avoid automatically guessing a video for an unmatched lesson.
 */
const SOURCES: Record<string, { youtube_id: string; title: string; start_seconds?: number; end_seconds?: number }[]> = {
  "The cell and cell theory": [
    { youtube_id: "8IlzKri08kk", title: "Introduction to Cells: The Grand Cell Tour | Amoeba Sisters", start_seconds: 70, end_seconds: 195 },
  ],
  "Prokaryotic and eukaryotic cells": [
    { youtube_id: "8IlzKri08kk", title: "Prokaryotes and eukaryotes | Amoeba Sisters", start_seconds: 115, end_seconds: 195 },
  ],
  "Plant cells, animal cells, and a short review": [
    { youtube_id: "8IlzKri08kk", title: "Comparing plant and animal cells | Amoeba Sisters", start_seconds: 430, end_seconds: 500 },
  ],
  "Osmosis": [
    { youtube_id: "L-osEc07vMs", title: "Osmosis and Water Potential (Updated) | Amoeba Sisters", start_seconds: 59 },
  ],
  "Cell division and mitosis": [
    { youtube_id: "ShEzlXZPpPM", title: "Mitosis (UPDATED 2026) | Amoeba Sisters" },
  ],
  "Meiosis I and meiosis II": [
    { youtube_id: "VzDMG7ke69g", title: "Meiosis (Updated) | Amoeba Sisters", start_seconds: 216 },
  ],
  "Why cell division matters": [
    { youtube_id: "ShEzlXZPpPM", title: "Mitosis for growth and repair | Amoeba Sisters", start_seconds: 32, end_seconds: 85 },
  ],
  "What heredity is and why it matters": [
    { youtube_id: "8m6hHRlKwxY", title: "DNA, Chromosomes, Genes, and Traits: An Intro to Heredity | Amoeba Sisters" },
  ],
  "Genes, DNA, and how genes work": [
    { youtube_id: "8m6hHRlKwxY", title: "Genes, DNA, and heredity | Amoeba Sisters", start_seconds: 205 },
  ],
  "Chromosomes and their relationship to genes": [
    { youtube_id: "8m6hHRlKwxY", title: "Chromosomes and genes | Amoeba Sisters", start_seconds: 330 },
  ],
  "Arithmetic and weighted means": [
    { youtube_id: "XZo4xyJXCak", title: "Introduction to Statistics | The Organic Chemistry Tutor" },
  ],
  "Ungrouped median and mode": [
    { youtube_id: "XZo4xyJXCak", title: "Introduction to Statistics | The Organic Chemistry Tutor" },
  ],
  "Construct and interpret a box plot": [
    { youtube_id: "XZo4xyJXCak", title: "Introduction to Statistics | The Organic Chemistry Tutor" },
  ],
  "Select and draw graphs": [
    { youtube_id: "XZo4xyJXCak", title: "Introduction to Statistics | The Organic Chemistry Tutor" },
  ],
  "Build and verify frequency distributions": [
    { youtube_id: "XZo4xyJXCak", title: "Introduction to Statistics | The Organic Chemistry Tutor" },
  ],
  // Added 25 December 2026: title, channel and subject checked on each video's own page.
  "Model events over an interval": [
    { youtube_id: "jmqZG6roVqU", title: "An Introduction to the Poisson Distribution | jbstatistics" },
  ],
  "Count trials through the first success": [
    { youtube_id: "zq9Oz82iHf0", title: "An Introduction to the Geometric Distribution | jbstatistics" },
  ],
  "Moments, tails and lack of memory": [
    { youtube_id: "zq9Oz82iHf0", title: "An Introduction to the Geometric Distribution | jbstatistics" },
  ],
  "Select from a finite population": [
    { youtube_id: "L2KMttDm3aY", title: "An Introduction to the Hypergeometric Distribution | jbstatistics" },
  ],
  "Derive and use binomial results": [
    { youtube_id: "8fqkQRjcR1M", title: "The Binomial Distribution: Mathematically Deriving the Mean and Variance | jbstatistics" },
  ],
  "Gamma function and normalisation": [
    { youtube_id: "J0Yzmb_PY3Y", title: "39 - The gamma distribution - an introduction | Ox educ" },
  ],
  "Moments and a labelled connection": [
    { youtube_id: "J0Yzmb_PY3Y", title: "39 - The gamma distribution - an introduction | Ox educ" },
  ],
  "Implement simple random sampling": [
    { youtube_id: "be9e-Q-jC-0", title: "Sampling: Simple Random, Convenience, systematic, cluster, stratified - Statistics Help | Dr Nic's Maths and Stats" },
  ],
  "Stratify for subgroup representation": [
    { youtube_id: "be9e-Q-jC-0", title: "Sampling: Simple Random, Convenience, systematic, cluster, stratified - Statistics Help | Dr Nic's Maths and Stats" },
  ],
  "Sample clusters": [
    { youtube_id: "be9e-Q-jC-0", title: "Sampling: Simple Random, Convenience, systematic, cluster, stratified - Statistics Help | Dr Nic's Maths and Stats" },
  ],
  "Use a random start and fixed interval": [
    { youtube_id: "be9e-Q-jC-0", title: "Sampling: Simple Random, Convenience, systematic, cluster, stratified - Statistics Help | Dr Nic's Maths and Stats" },
  ],
  "Plan sample size for a proportion": [
    { youtube_id: "mmgZI2G6ibI", title: "Confidence Intervals for a Proportion: Determining the Minimum Sample Size | jbstatistics" },
  ],
  "Work with category counts": [
    { youtube_id: "gkgyg-eR0TQ", title: "Chi-square Tests for One-way Tables | jbstatistics" },
  ],
  "Compare several population means": [
    { youtube_id: "ZQEmSzrmBJc", title: "How to Calculate a One-Way ANOVA by Hand | Daniel Storage" },
  ],
  "Compute the ANOVA table": [
    { youtube_id: "ZQEmSzrmBJc", title: "How to Calculate a One-Way ANOVA by Hand | Daniel Storage" },
  ],
  "Permutations and repeated symbols": [
    { youtube_id: "XJnIdRXUi7A", title: "Permutations and Combinations Tutorial | The Organic Chemistry Tutor" },
  ],
  "Combinations and restrictions": [
    { youtube_id: "XJnIdRXUi7A", title: "Permutations and Combinations Tutorial | The Organic Chemistry Tutor" },
  ],
  "Permutations combinations and repeated letters": [
    { youtube_id: "XJnIdRXUi7A", title: "Permutations and Combinations Tutorial | The Organic Chemistry Tutor" },
  ],
  "Replacement and total probability": [
    { youtube_id: "UzEPJEQF4W0", title: "The Law of Total Probability | Steve Brunton" },
  ],
  "What living things are and how they stay alive": [
    { youtube_id: "cQPVXrV0GNA", title: "Characteristics of Life | Amoeba Sisters" },
  ],
  "Living versus non-living things": [
    { youtube_id: "cQPVXrV0GNA", title: "Characteristics of Life | Amoeba Sisters" },
  ],
  "Levels of cell organisation": [
    { youtube_id: "EtWknf1gzKo", title: "Biological Levels in Biology: The World Tour | Amoeba Sisters" },
  ],
  "Taxonomy and the hierarchy of life": [
    { youtube_id: "DVouQRAKxYo", title: "Classification | Amoeba Sisters" },
  ],
  "Mendel’s experiments and genetic terms": [
    { youtube_id: "i-0rSv6oxSY", title: "Monohybrids and the Punnett Square Guinea Pigs | Amoeba Sisters" },
  ],
  "Grouped median and mode": [
    { youtube_id: "zjHfAhcU6kE", title: "Mean, Median, and Mode of Grouped Data & Frequency Distribution Tables Statistics | The Organic Chemistry Tutor" },
  ],
  "Frequency formulas and coefficient of variation": [
    { youtube_id: "yvKrZfvZWe0", title: "Mean, Variance & Standard Deviation of Grouped Data │ Statistics | GoTutor Math" },
  ],
  "Discrete and continuous measurements": [
    { youtube_id: "cz4nPSA9rlc", title: "Continuous vs Discrete Data | The Organic Chemistry Tutor" },
  ],
  "Integration by parts": [
    { youtube_id: "dqaDSlYdRcs", title: "Integration by Parts | Patrick J" },
  ],
  "Deterministic finite automata": [
    { youtube_id: "40i4PKpM0cI", title: "Deterministic Finite Automata (Example 1) | Neso Academy" },
  ],
  "Meaning, purpose and workflow": [
    { youtube_id: "XBJvKbHzLNE", title: "5 Steps to Statistical Analysis | Research Graduate" },
  ],
  "Descriptive, deductive and inductive reasoning": [
    { youtube_id: "46SFdvsdFK0", title: "Descriptive and Inferential Statistics | ChemComplete" },
    { youtube_id: "U2L_E3hsP-k", title: "Deductive vs Inductive Reasoning (4 Minute Explainer) | Social Science Explainer" },
  ],
  "Data, information and units": [
    { youtube_id: "ytkVmSlkPeI", title: "What's the difference between data and information? | Labour Market Information Council" },
  ],
  "Primary and secondary sources": [
    { youtube_id: "eFnzMywjFew", title: "Primary Data Vs Secondary Data (Easiest Explanation) | Helpful Professor Explains!" },
  ],
  "Choose a collection method": [
    { youtube_id: "upwN-psR6UY", title: "Data Collection Methods Explained with Examples | DouLkifl" },
  ],
  "Producers and users": [
    { youtube_id: "p6RibNWoSyg", title: "STA 758 (NSIS Lecture 1): Introduction to National and International Statistical Systems | Olusanya Olubusoye" },
  ],
  "Evaluate a published statistic": [
    { youtube_id: "DVCaGDIcfpU", title: "Misleading Statistics: How to Spot Four Traps | Math & Physics Made Simple" },
  ],
  "Preserve individual observations": [
    { youtube_id: "_7m0Q_m2ppg", title: "Statistics - How to make a stem and leaf plot | MySecretMathTutor" },
  ],
  "Harmonic and geometric means": [
    { youtube_id: "aZI53KyZa4g", title: "Every Type of Average Explained: Arithmetic, Geometric, Harmonic, and Quadratic Means | Simple Explanations by Dheirya Tyagi" },
  ],
  "Ranks and interpolation": [
    { youtube_id: "5YWR9aeMRUM", title: "INTRODUCTION TO STATISTICS: FORMULAE FOR QUARTILES, DECILES AND PERCENTILES FOR UNGROUPED DATA | My Learning Space by Abefe" },
  ],
  "Grouped quantiles and spread": [
    { youtube_id: "9zV3H-Dh0Sk", title: "Statistics: Quartiles of Grouped Data | Oninab Academy" },
    { youtube_id: "SfiTk5xdZQ4", title: "Statistics: Percentiles of Grouped Data | Oninab Academy" },
  ],
  "Range, absolute deviations and variance": [
    { youtube_id: "Cx2tGUze60s", title: "Measures of Variability (Variance, Standard Deviation, Range, Mean Absolute Deviation) | jbstatistics" },
  ],
  "Asymmetry and Pearson coefficients": [
    { youtube_id: "foPXn5rGD2M", title: "Statistics: Skewness and the Pearsons Coefficient | Linda Williams" },
  ],
  "Moments and kurtosis": [
    { youtube_id: "dy6W7tm2-UI", title: "Statistical Moments: Mean, Variation, Skewness, Kurtosis | DataMListic" },
  ],
  "Map outcomes to numbers": [
    { youtube_id: "0P5WRKihQ4E", title: "Introduction to Discrete Random Variables and Discrete Probability Distributions | jbstatistics" },
  ],
  "Discrete and continuous models": [
    { youtube_id: "dOr0NKyD31Q", title: "Discrete and continuous random variables | Khan Academy" },
  ],
  "Compute moments": [
    { youtube_id: "Vyk8HQOckIE", title: "The Expected Value and Variance of Discrete Random Variables | jbstatistics" },
  ],
  "Transform and combine variables": [
    { youtube_id: "77ro0bYVvtY", title: "Variance of a Linear Function of a Random Variable | Inexorable Videos" },
  ],
  "Events and axioms": [
    { youtube_id: "SkidyDQuupA", title: "Introduction to Probability, Basic Overview - Sample Space, & Tree Diagrams | The Organic Chemistry Tutor" },
    { youtube_id: "F8G24I4kj9o", title: "Axiomatic approach to Probability | Khan Academy India - English" },
  ],
  "Addition, complements and independence": [
    { youtube_id: "B1v9OeCTlu0", title: "Basics of Probability: Unions, Intersections, and Complements | jbstatistics" },
    { youtube_id: "mVnWMcehBA4", title: "Probability Rules! (Rules of Basic Probability) | Simpson_Math" },
  ],
  "Condition on the correct denominator": [
    { youtube_id: "TJcAJa-90Fk", title: "Conditional probability with two-way tables | Dr Adam T" },
  ],
  "Build a step distribution function": [
    { youtube_id: "T5UJ8QfsNUA", title: "The Discrete Cumulative Distribution Function (CDF) | Dr. Dylan Spicker" },
  ],
  "Read probabilities from jumps": [
    { youtube_id: "xGfgmohi_ow", title: "Cumulative Distribution Functions for Discrete Random Variables | Christina Knudson (Dr. Knudson)" },
  ],
  "Normalise a density": [
    { youtube_id: "chzg_L9BMRA", title: "Finding the constant k and distribution function of random variable from the given Density Function | ECE by MVK" },
  ],
  "Move between density and CDF": [
    { youtube_id: "1aFrMyZcnSw", title: "PDF to CDF- Cumulative Distribution Function (CDF)- Probability Density Function (PDF)- CDF from PDF | Engineering Made Easy" },
  ],
  "Recognise the model": [
    { youtube_id: "3dxZD_RnGGg", title: "An introduction to the Bernoulli and binomial distributions | Ben Lambert" },
  ],
  "Check sums and moments": [
    { youtube_id: "65n_v92JZeE", title: "The Poisson Distribution: Mathematically Deriving the Mean and Variance | jbstatistics" },
    { youtube_id: "hDlIfteBI6c", title: "S1 Lesson 10 - The Poisson Approximation of the Binomial Distribution | Bitwise Maths" },
  ],
  "Moments and finite population adjustment": [
    { youtube_id: "GCC1gjjQ5NY", title: "Hypergeometric Distribution - Mean and Variance | Shawn Parvini" },
  ],
  "Constant density on a finite interval": [
    { youtube_id: "-qt8CPIadWQ", title: "An Introduction to the Continuous Uniform Distribution | jbstatistics" },
  ],
  "Derive location and spread": [
    { youtube_id: "5n0Y1f4_Fdg", title: "Uniform Distribution Mean and Variance Proof | Boer Commander" },
  ],
  "Recognise a normal model": [
    { youtube_id: "iYiOVISWXS4", title: "An Introduction to the Normal Distribution | jbstatistics" },
  ],
  "Standardise and read areas": [
    { youtube_id: "4R8xm19DmPM", title: "Standardizing Normally Distributed Random Variables | jbstatistics" },
  ],
  "Locate the preliminary material": [
    { youtube_id: "zjHfAhcU6kE", title: "Mean, Median, and Mode of Grouped Data & Frequency Distribution Tables Statistics | The Organic Chemistry Tutor" },
  ],
  "Reconcile conventions before computing": [
    { youtube_id: "9ONRMymR2Eg", title: "The Sample Variance: Why Divide by n-1? | jbstatistics" },
    { youtube_id: "q9YupUH37NQ", title: "Inclusive vs. Exclusive Interquartile Range | PsychExamReview" },
  ],
  "Distinguish population, sample and design": [
    { youtube_id: "5qO3EDInPLE", title: "How to define population, sampling frame, sampling unit, sample | What's The Point?" },
  ],
  "Allocation and uncertainty": [
    { youtube_id: "S51pQXLW0IY", title: "Allocation of Sample Size in Stratified Sampling in 2021 | Asad International Academy" },
    { youtube_id: "E5wWzyJi2rU", title: "Mean and Standard Error of a Sampling Distribution of Sample Means | Math and Stats Help" },
  ],
  "Write hypotheses and select a tail": [
    { youtube_id: "DTBpks5e67U", title: "Hypothesis Testing - One Tailed and Two Tailed Tests | Learn2Stats" },
  ],
  "Match test structure to the data": [
    { youtube_id: "P83D-5F21DA", title: "Independent vs. Paired T-Tests: When To Use Each | Edge Math" },
  ],
  "Test association in a table": [
    { youtube_id: "L1QPBGoDmT0", title: "Chi-square Tests of Independence (Chi-square Tests for Two-Way Tables) | jbstatistics" },
  ],
  "Randomisation, replication and local control": [
    { youtube_id: "upelnMdjKPA", title: "Principles of Experimental Research Design: Randomization-Replication-Control | Management Tutorials" },
  ],
  "Association and scope of inference": [
    { youtube_id: "-y2BeI7xlnE", title: "Confounding, Correlation and Causation | Aggie Math" },
  ],
  "Define a sampling investigation": [
    { youtube_id: "JwKr2ipkm7c", title: "Sample, Sampling Unit and Sampling Frame | Just Like A Stream" },
  ],
  "Select at successive stages": [
    { youtube_id: "wvLyWESshkU", title: "Multistage Sampling: Definition, Examples | Stephanie Glen" },
  ],
  "Use quotas with their limitations": [
    { youtube_id: "jjGnRsdRUmk", title: "What is Quota Sampling: How to Use Quota Sampling | SurveySparrow" },
  ],
  "Use expert judgement appropriately": [
    { youtube_id: "XHAjsi1Voec", title: "Purposive Sampling: Definition, Examples | Stephanie Glen" },
  ],
  "Set the question before the test": [
    { youtube_id: "vmVg8lLBqus", title: "Null and Alternative Hypotheses in Statistics (7-8) | Research By Design" },
  ],
  "Interpret errors, power and p-values": [
    { youtube_id: "7mE-K_w1v90", title: "Type I Errors, Type II Errors, and the Power of the Test | jbstatistics" },
  ],
  "Choose z or t from assumptions": [
    { youtube_id: "vw2IPZ2aD-c", title: "Hypothesis tests on one mean: t test or z test? | jbstatistics" },
  ],
  "Follow a complete testing sequence": [
    { youtube_id: "xuItoKmd7iQ", title: "One Sample T Test for the Mean Example | Learn2Stats" },
  ],
  "Separate independent and paired designs": [
    { youtube_id: "6twJZKLqT5c", title: "Paired versus unpaired experimental design and t-Tests | David Metzler" },
  ],
  "Use an appropriate alternative": [
    { youtube_id: "2-ecXltt2vI", title: "Welch (Unpooled Variance) t Tests and Confidence Intervals: Introduction | jbstatistics" },
  ],
  "Test a single population proportion": [
    { youtube_id: "zyNHPgbmJc4", title: "Hypothesis Testing on One Population Proportion Example 1 | Jackson Fox" },
  ],
  "Compare two independent proportions": [
    { youtube_id: "OIYkOiQX3fk", title: "Inference for Two Proportions: An Example of a Confidence Interval and a Hypothesis Test | jbstatistics" },
  ],
  "Distinguish estimator, estimate and parameter": [
    { youtube_id: "Yqhei-_h5FE", title: "Estimates and Estimators: What are they (and how do they differ) | Dr. Dylan Spicker" },
  ],
  "Compare estimator properties": [
    { youtube_id: "AERMb-fkMWY", title: "Properties of Estimators | BIOS 6611" },
  ],
  "Interpret and construct intervals": [
    { youtube_id: "fOiYHksHGgM", title: "Estimating Mu When Sigma is Known | Math with Professor Jones" },
  ],
  "Proportions and differences": [
    { youtube_id: "hIZTAPUFcT8", title: "Confidence Interval for Difference Between Two Proportions | Zach's Math Zone" },
  ],
  "Plan sample size for a mean": [
    { youtube_id: "7zcbVaVz_P8", title: "Confidence Intervals for One Mean: Determining the Required Sample Size | jbstatistics" },
  ],
  "History and meaning of biology": [
    { youtube_id: "NdOEconjH_0", title: "The History of Biology (Biology) | Binogi International" },
  ],
  "Branches of biology and why they matter": [
    { youtube_id: "eTX6uCMM7SY", title: "Introduction to Biology: Branches, Scope, and Importance Explained! | Smart Science" },
  ],
  "Kingdom Monera": [
    { youtube_id: "vU3_cCdUQNI", title: "Kingdom Monera: Characteristics, Classification and Examples | A-Z SCIENCE" },
  ],
  "Kingdom Protista": [
    { youtube_id: "DaehcP7GkHI", title: "Kingdom Protista | MooMooMath and Science" },
  ],
  "Fungi, plants, and animals": [
    { youtube_id: "6dub9UGH10Y", title: "5 Kingdom Classification of Living Organisms | Khan Academy India - English" },
  ],
  "Diffusion": [
    { youtube_id: "jhszFBtBPoI", title: "Diffusion | Amoeba Sisters" },
  ],
  "Objects, classes and relationships": [
    { youtube_id: "6XrL5jXmTwM", title: "UML class diagrams | Lucid Software" },
    { youtube_id: "HtH8bjo1Cp4", title: "UML object diagram tutorial: How to build your own with Lucidchart | Lucid Software" },
  ],
  "Decision tables and process descriptions": [
    { youtube_id: "bn3sMTi3kEg", title: "Writing Decision Tables | RapidGenVideo" },
  ],
  "Alphabets, strings and languages": [
    { youtube_id: "tX8OCnzVJCw", title: "Theory of Computation: Formal Languages | EduFulness EFN" },
  ],
  "Nondeterminism and equivalent languages": [
    { youtube_id: "--CSVsFIDng", title: "Conversion of NFA to DFA | Neso Academy" },
  ],
  "Pushdown automata and Turing machines": [
    { youtube_id: "4ejIAmp_Atw", title: "Pushdown Automata (Introduction) | Neso Academy" },
    { youtube_id: "PvLaPKPzq2I", title: "Turing Machine - Introduction (Part 1) | Neso Academy" },
  ],
  "E-commerce participants and transactions": [
    { youtube_id: "JgOWV-8C4Xs", title: "Types of E-Commerce Explained | The Learning Studio" },
  ],
  "Electronic payments and trust": [
    { youtube_id: "hWQCiO04CXk", title: "Payment Gateway, Payment Processor and Payment Security Explained | ByteMonk" },
  ],
  "Arrays and indexed access": [
    { youtube_id: "Pk34JbO9SbE", title: "Arrays Explained: Why Access Is O(1) and Inserting Is Slow | Aplusplus" },
  ],
  "Linked lists and references": [
    { youtube_id: "N6dOwBde7-M", title: "Learn Linked Lists in 13 minutes | Bro Code" },
    { youtube_id: "F8AbOfQwl1c", title: "Linked lists in 4 minutes | Michael Sambol" },
  ],
  "Stacks, queues and removal order": [
    { youtube_id: "fT8bBRb_PEc", title: "Stack vs Queue: LIFO vs FIFO Explained with Real Examples | Fun with Learning Technology" },
  ],
  "Binary search and hashing": [
    { youtube_id: "hDn8iOc30Tk", title: "Binary Search Algorithm - Computerphile | Computerphile" },
    { youtube_id: "KyUTuwz_b7Q", title: "Hash Tables and Hash Functions | Computer Science Lessons" },
  ],
  "Operating systems as resource managers": [
    { youtube_id: "vBURTt97EkA", title: "Introduction to Operating Systems | Neso Academy" },
  ],
  "Processes, threads and scheduling": [
    { youtube_id: "OrM7nZcxXZU", title: "Process Management (Processes and Threads) | Neso Academy" },
    { youtube_id: "EWkQl0n0w5M", title: "Introduction to CPU Scheduling | Neso Academy" },
  ],
  "Deadlocks and resource allocation": [
    { youtube_id: "23xp51q2LP0", title: "deadlock characterization part 1 | Sudhakar Atchala" },
  ],
  "Perception, reasoning, learning and action": [
    { youtube_id: "uMWaOv9-oHo", title: "Intelligence composed of: AI | Education 4u" },
  ],
  "Intelligent agents and environments": [
    { youtube_id: "fCSvGlhl7sA", title: "Agents & Environments Sensor Percept Actions and Actuator in Artificial Intelligence Mahesh Huddar | Mahesh Huddar" },
    { youtube_id: "_b8o2DvMdis", title: "AI - Ch02 - Intelligent Agents | Badri Adhikari" },
  ],
  "Knowledge representation and semantic networks": [
    { youtube_id: "ApJb1mh18sE", title: "Semantic Networks in Artificial Intelligence with Examples | T V Nagaraju Technical" },
  ],
  "Innovation and product development": [
    { youtube_id: "uKGFP2qxKm0", title: "What is New Product Development (NPD)? And How to Do it... | Online PM Courses - Mike Clayton" },
  ],
  "Feasibility, ethics and new ventures": [
    { youtube_id: "nxOXXDmEf00", title: "What is Feasibility Study? | ThePrefectBA" },
  ],
  "Identifying and preserving digital evidence": [
    { youtube_id: "9sJkM0bUF3c", title: "What is chain of custody and why is it important for digital evidence? | eyeWitness to Atrocities" },
  ],
  "Digital evidence and its challenges": [
    { youtube_id: "WDOwYuRIY2E", title: "Order of Volatility - CompTIA Security+ SY0-401: 2.4 | Professor Messer" },
  ],
  "Forensic investigation and reporting": [
    { youtube_id: "kKIruepUeX0", title: "The Digital Forensics Process: From Collection to Analysis | FortMesa" },
    { youtube_id: "y4KtjevYZ7s", title: "How to Write a Digital Forensics Report That Holds Up to Scrutiny | Joshua Moses Cybertrace Foundation" },
  ],
  "Data, information and databases": [
    { youtube_id: "ytkVmSlkPeI", title: "What's the difference between data and information? | Labour Market Information Council" },
    { youtube_id: "6Iu45VZGQDk", title: "Introduction to Database Management Systems | Neso Academy" },
  ],
  "File systems and database management": [
    { youtube_id: "U5Gg9R-Dc0Q", title: "File System vs. Database Management System | Neso Academy" },
  ],
  "Simplex, half-duplex and full-duplex": [
    { youtube_id: "RzAXEQ4XsSI", title: "Simplex, Half-Duplex and Full-Duplex Communication | ALL ABOUT ELECTRONICS" },
  ],
  "Serial transmission and synchronisation": [
    { youtube_id: "SLjjgjp2bAA", title: "Synchronous and Asynchronous Transmission | MrBrownCS" },
  ],
  "Layered networks and error detection": [
    { youtube_id: "3up1FsVRUfE", title: "The OSI Model and TCP/IP: Explained | CBT Nuggets" },
    { youtube_id: "Hms8yylfuOg", title: "CN 10 : Error Detection & Correction Methods | CS & IT Tutorials by Vrushali 👩‍🎓" },
  ],
  "Indices and changes of base": [
    { youtube_id: "Xv6nkPEHl7U", title: "Laws of Indices: How Do Negative and Fractional Powers Work? | Maths Academy" },
    { youtube_id: "fJrMsmenPIQ", title: "Rewriting two exponents to the same base so you can use the one to one property to solve | Brian McLogan" },
  ],
  "Logarithms and domain checks": [
    { youtube_id: "bj5dXgqe_JI", title: "Solving Logarithmic Equations (Including Extraneous Solutions/Restrictions) • [8.4b] PRE-CALCULUS 12 | the AllAroundMathGuy" },
  ],
  "Surds conjugates and radical equations": [
    { youtube_id: "nGMfH1blU_g", title: "Surds lesson 8 - Rationalising denominators using conjugates | Eddie Chan" },
    { youtube_id: "0KdObQUofJU", title: "Solve Square Root Equations with Extraneous Solutions | Eat Pi" },
  ],
  "Quadratic roots and inequalities": [
    { youtube_id: "kBSj35rik8w", title: "How To Find The Sum and Product of the Roots of a Quadratic Equation - Algebra | The Organic Chemistry Tutor" },
    { youtube_id: "vBm9-aMWJfc", title: "Solving Quadratic Inequalities (the easy way!) | vinteachesmath" },
  ],
  "Arithmetic and geometric progressions": [
    { youtube_id: "Tj89FA-d0f8", title: "Sequences and Series (Arithmetic & Geometric) Quick Review | Mario's Math Tutoring" },
  ],
  "How induction works": [
    { youtube_id: "GdM_iA1Zek4", title: "Intro to Mathematical Induction | Dr. Trefor Bazett" },
  ],
  "Sum of the first n integers": [
    { youtube_id: "cdxEmTYM5Bg", title: "Induction Proof for Sum of first n Natural Numbers (1+2+3+...+n) | Wrath of Math" },
  ],
  "Squares and odd-number sums": [
    { youtube_id: "JiBd5yyYfUE", title: "Mathematical Induction Proof for the Sum of Squares | The Math Sorcerer" },
    { youtube_id: "-Oz6lilDSNk", title: "Proof by Induction: Example 1 (sum of odds) | Dr. Yorgey's videos" },
  ],
  "Geometric sums by induction": [
    { youtube_id: "NFIymrfOkDU", title: "Proof of Sum of Geometric Series Formula (using proof by induction) | Tulla Maths" },
  ],
  "Real-number families": [
    { youtube_id: "0M8isaEu1EU", title: "Number Systems (Natural, Integer, Rational, Irrational, & Real Numbers) | MrBrownCS" },
  ],
  "Rational and irrational numbers": [
    { youtube_id: "hNk2xr4MUS8", title: "Rational and Irrational Numbers | The Organic Chemistry Tutor" },
  ],
  "Comparing real numbers": [
    { youtube_id: "j-JEAiC8tWM", title: "8.2D Compare and Order Real Numbers l Math with Ms. Huang | Alanya Giannetto" },
  ],
  "Properties of real numbers": [
    { youtube_id: "Ax3kefkdEP8", title: "Using Properties of Real Numbers: Commutative, Associative, Distributive, Inverse, and Identity | Minute Math" },
  ],
  "Order of operations": [
    { youtube_id: "dAgfnK528RA", title: "Math Antics - Order Of Operations | mathantics" },
  ],
  "Variables and expressions": [
    { youtube_id: "rIzLVJvbgIA", title: "Common Core Algebra I.Unit .Lesson .Variables and Expressions | eMATHinstruction" },
  ],
  "Solving one-step equations": [
    { youtube_id: "vcHDBPZ4Sj8", title: "Solving One-Step Equations | Kate's Math Lessons" },
  ],
  "Equations with rational numbers": [
    { youtube_id: "m27OXya-cr0", title: "Solving One-Step Equations with Rational Coefficients | Wrestle with Math" },
  ],
  "Sequences, series and sigma notation": [
    { youtube_id: "kj4RJ4xHnTY", title: "Series, Sums, and Sigma Notation | David Smeeth's Math Videos" },
  ],
  "Arithmetic sequences and nth terms": [
    { youtube_id: "PStn9zHgXHU", title: "How To Find The Nth Term of an Arithmetic Sequence | The Organic Chemistry Tutor" },
  ],
  "Arithmetic series and means": [
    { youtube_id: "XZJdyPkCxuE", title: "Arithmetic Sequences and Arithmetic Series - Basic Introduction | The Organic Chemistry Tutor" },
    { youtube_id: "qghDTPCZNiw", title: "Arithmetic mean - Insert n arithmetic means between two given number - solved example | MathsSmart" },
  ],
  "Geometric sequences and finite sums": [
    { youtube_id: "zRKZ0-kOUZM", title: "Geometric Series and Geometric Sequences - Basic Introduction | The Organic Chemistry Tutor" },
  ],
  "Geometric means and infinite sums": [
    { youtube_id: "rnYt0UL2URI", title: "Insert Two Geometric Means (GM) Between Two Numbers | LearnAndGrow.online" },
    { youtube_id: "MXn7IXYrRdI", title: "Converging Geometric Series and the Infinite Sum of a Geometric Sequence | Radford Mathematics" },
  ],
  "Test an even function": [
    { youtube_id: "5B04EB8MV_U", title: "How to Algebraically Show That a Function is Even | Brian McLogan" },
  ],
  "Test an odd function": [
    { youtube_id: "UYMlHmluO1U", title: "Larn How to Determine Algebraically If a Function is Odd or Not | Brian McLogan" },
  ],
  "Evaluate a polynomial limit": [
    { youtube_id: "NswmsBaFkOM", title: "How To Find The Limit of a Polynomial Function - Calculus | The Organic Chemistry Tutor" },
  ],
  "Differentiate a power": [
    { youtube_id: "9Yz-RCdS2Tg", title: "The Power Rule For Derivatives | The Organic Chemistry Tutor" },
  ],
  "Explain the constant rule": [
    { youtube_id: "cyn6CDnAlcA", title: "The Constant Rule For Derivatives | The Organic Chemistry Tutor" },
  ],
  "Standard antiderivatives": [
    { youtube_id: "e1nxhJQyLYI", title: "Basic Integration... How? (NancyPi) | NancyPi" },
  ],
  "Integration by substitution": [
    { youtube_id: "98e3gWSrKnE", title: "Integration By Substitution: Antiderivatives | MathDoctorBob" },
  ],
  "Repeated integration by parts": [
    { youtube_id: "ODdk2TybmsU", title: "Integral of x^2 e^x: Integration Walkthrough (Parts Twice) | Yacine Koucha" },
  ],
  "Cyclic integration by parts": [
    { youtube_id: "Xa0kNcSWbpI", title: "Cyclical integration by parts (MathsCasts) | Swinburne Commons" },
  ],
  "Partial fractions with distinct linear factors": [
    { youtube_id: "bKgbnWcUyEE", title: "Integration By Partial Fractions (distinct linear factors) | bprp calculus basics" },
  ],
  "Repeated factors and irreducible quadratics": [
    { youtube_id: "WcC2KoIDaok", title: "Partial fractions integral with irreducible quadratic and repeated linear factor 1/((x^2+1)(x+1)^2) | Zak's Lab" },
  ],
  "Reduction formulas for exponential integrals": [
    { youtube_id: "IICz-AoPDZg", title: "Reduction formula Integral of x^n e^ax | Math Geeks" },
  ],
  "Reduction formulas for trigonometric products": [
    { youtube_id: "0FyZ7FlPMhw", title: "52. Reduction Formula - Integration of Sin^mx Cos^nx (Part-1) | Ally Learn" },
  ],
  "Partial derivatives: hold other variables fixed": [
    { youtube_id: "3el8XsxI6C8", title: "How to find Partial Derivative of a function | Tambuwal Maths Class" },
  ],
  "Sum, product and quotient rules for partial derivatives": [
    { youtube_id: "WOW8DAlJJWc", title: "Partial Derivatives: Product Rule | Math Tutorials" },
    { youtube_id: "JHP3L9kuhf0", title: "How to use the Quotient Rule to Find Both First Order Partial Derivatives of f(x, y) = xy/(x + y) | The Math Sorcerer" },
  ],
  "Chain rule and second partial derivatives": [
    { youtube_id: "aPV4IHgB46k", title: "The chain rule for functions of 2 variables (MathsCasts) | Swinburne Commons" },
    { youtube_id: "0DibKlH5g1Q", title: "Multivariable Calculus 1.3.4 - Second Partial Derivatives and Clairaut's Theorem | The Tutor Wizard Inc." },
  ],
  "Implicit differentiation of related variables": [
    { youtube_id: "XzUaKKh_PTk", title: "Implicit Differentiation Explained Clearly: 8 Examples You Can Actually Follow | The Math Standard" },
  ],
  "Maclaurin series and binomial expansion": [
    { youtube_id: "Igj88GKARxQ", title: "11_3 Binomial Series | Katie Lucero" },
  ],
  "Maclaurin expansion of sine": [
    { youtube_id: "mPY6ACPSRoM", title: "Maclaurin Series Expansion of sin (x) & Application | Functions & Calculus by Professor Calculish" },
  ],
  "Taylor expansion about a nonzero point": [
    { youtube_id: "8XDxDMcgh0g", title: "The Taylor Series for f(x) = ln(x) at x = 1 | MathDoctorBob" },
  ],
  "Stationary points and the second derivative test": [
    { youtube_id: "N47oyefypFM", title: "How To Find Local Max/Min Values & Inflection Points Using 2nd Derivative Test ( Calculus 1 ) | That One Math Chick" },
  ],
  "Inflection points require a change of concavity": [
    { youtube_id: "OhqNbQi9QPk", title: "Concavity, Inflection Points, and Second Derivative | The Organic Chemistry Tutor" },
  ],
  "Domains of real functions": [
    { youtube_id: "cJ4sORDTDXs", title: "How To Find The Domain of a Function - Radicals, Fractions and Square Roots- Interval Notation | Solution hub Academy" },
  ],
  "Continuity and epsilon-delta limits": [
    { youtube_id: "ZBUBoqHEoE4", title: "Limits and Continuity: Epsilon Delta Proofs | djdmath" },
    { youtube_id: "O98eOlHyWmQ", title: "This is the Epsilon Delta Definition of Continuity | Wrath of Math" },
  ],
  "Successive and nth derivatives": [
    { youtube_id: "TqM8fZcFOOA", title: "7.1 Leibnitz's theorem and nth derivatives (FP1 - Chapter 7: Methods in calculus) | Hinds Maths" },
    { youtube_id: "uqWtHST48kM", title: "Find the Nth Derivative of 1/x | Tambuwal Maths Class" },
  ],
  "Rolle and mean value theorems": [
    { youtube_id: "0jiVRRKmGoE", title: "Rolle's Theorem Explained and Mean Value Theorem For Derivatives - Examples - Calculus | The Organic Chemistry Tutor" },
  ],
  "Limits and continuity in two variables": [
    { youtube_id: "hSM2FFLmBDM", title: "Multivariable limits and continuity | Dr. Bevin Maultsby" },
  ],
  "Euler theorem for homogeneous functions": [
    { youtube_id: "YJj-vGEeq_0", title: "Euler’s Theorem on Homogeneous Functions | AISSMS INSTITUTE OF INFORMATION TECHNOLOGY - IOIT" },
  ],
  "Total derivatives along a curve": [
    { youtube_id: "9yCtWfI_Vjg", title: "The Multi-Variable Chain Rule: Derivatives of Compositions | Dr. Trefor Bazett" },
  ],
  "Jacobians and coordinate changes": [
    { youtube_id: "YqMelRryG8U", title: "Oxford Calculus: Jacobians Explained | Tom Rocks Maths" },
  ],
  "Two-variable stationary point classification": [
    { youtube_id: "C8ec_NQB-B0", title: "Local Max, Min and Saddle Points - Full Example Explained | Dr. Weselcouch" },
  ],
  "Propositional logic": [
    { youtube_id: "AVl3wK2yTEc", title: "Propositional Logic: The Complete Crash Course | TrevTutor" },
  ],
  "Predicate logic": [
    { youtube_id: "gyoqX0W-NH4", title: "PREDICATE LOGIC and QUANTIFIER NEGATION - DISCRETE MATHEMATICS | TrevTutor" },
  ],
  "Sets and set operations": [
    { youtube_id: "4TlCToZZ5gA", title: "SET OPERATIONS - DISCRETE MATHEMATICS | TrevTutor" },
    { youtube_id: "YlKDp03Kg68", title: "The Principle of Inclusion-Exclusion (8.5.1) | SawFin Mathematics" },
  ],
  "Functions": [
    { youtube_id: "bZred_Ksz2k", title: "INJECTIVE, SURJECTIVE, and BIJECTIVE FUNCTIONS - DISCRETE MATHEMATICS | TrevTutor" },
  ],
  "Sequences and summation": [
    { youtube_id: "w9zIex42wnY", title: "Summations and Sigma Notation (2.4.3) | SawFin Mathematics" },
    { youtube_id: "Tj89FA-d0f8", title: "Sequences and Series (Arithmetic & Geometric) Quick Review | Mario's Math Tutoring" },
  ],
  "Set-counting and finite functions from the discrete-structures quiz": [
    { youtube_id: "wLNpW2NEQhM", title: "Counting: Find the Number of Functions and Bijective Functions (Discrete Math) | Mathispower4u" },
    { youtube_id: "YlKDp03Kg68", title: "The Principle of Inclusion-Exclusion (8.5.1) | SawFin Mathematics" },
  ],
  "Seventh-day Adventist philosophy of education": [
    { youtube_id: "F-olPT79cgA", title: "Does Seventh-day Adventist Education Make a Difference? | Seventh-day Adventist Church" },
    { youtube_id: "2zbAQR73iAI", title: "Essential Elements in the Philosophy of Adventist Education | Hartland College" },
  ],
  "The strength of wholistic education": [
    { youtube_id: "NiIgMu15HeE", title: "Chapter 1 - Source and Aim of True Education | EllenWhiteAudio - English" },
    { youtube_id: "W_BtTWZ4BG0", title: "Chapter 50 - What Comprises True Education? | Ants Talents - Family & Health Ministries" },
  ],
  "Christian curriculum design and instruction": [
    { youtube_id: "bTM-qZ4djrs", title: "Biblical Integration in Lesson Plans and in Life | The King's Academy, WPB, FL" },
    { youtube_id: "T_gL20A93yc", title: "Education _Chapter 6_Illustrations: The Schools of the Prophet | Eil -Ju (Jimmy Ketraban)" },
  ],
  "Truth and knowledge theories": [
    { youtube_id: "aTPIFNJlwXc", title: "Epistemology: Three types of knowledge, Three theories of Truth | Richard Hammerud" },
  ],
  "Traditional schools of philosophy and education": [
    { youtube_id: "bFdbxmkKOb8", title: "Idealism, Realism, Pragmatism, and Existentialism | JOBELATION" },
    { youtube_id: "cFY2zaQ39c0", title: "IDEALISM PHILOSOPHY OF EDUCATION | Jessie Roces Agudo Ed.D" },
  ],
  "Definitions and etymology of education": [
    { youtube_id: "sv5hK4crIRc", title: "What is Meaning of Education? | SimplyInfo" },
  ],
  "UNESCO, domains and the three Hs": [
    { youtube_id: "rKKGJjRkvXY", title: "Cognitive, Affective, and Psychomotor domains of learning Head, Heart, and Hands | Alisha Cordell" },
    { youtube_id: "yzsortPfWHo", title: "Four Pillars of Education | BRIGHT IDEAS of HJD" },
  ],
  "Philosophers on education": [
    { youtube_id: "WXchccLf1Vo", title: "Plato’s Philosophy of Education | PHILO-notes" },
    { youtube_id: "MVAQVAaBAbc", title: "Aristotle's Philosophy of Education: Key Concepts | PHILO-notes" },
    { youtube_id: "6jEd7GtpVlY", title: "Rousseau’s Philosophy of Education | PHILO-notes" },
    { youtube_id: "JOt0QNxHCG4", title: "John Dewey: Democracy and Education | CEE Video Channel" },
  ],
  "Branches and the meaning of philosophy": [
    { youtube_id: "i_oD6Tq8VbQ", title: "Branches of Philosophy | maximilian kikwembe" },
  ],
  "Bloom's taxonomy": [
    { youtube_id: "NjOa6l4GFJA", title: "Bloom's Taxonomy In 5 Minutes | Simplilearn" },
  ],
  "Behaviourism": [
    { youtube_id: "xvVaTy8mQrg", title: "Behaviorism: Pavlov, Watson, and Skinner | Alana Snow" },
  ],
  "Java declarations, identifiers and evaluation": [
    { youtube_id: "1C9f4mqDDlY", title: "Identifiers in Java | Neso Academy" },
    { youtube_id: "R7Y6HmaacFs", title: "Java Beginner Course - Arithmetic, Operators, and Expressions | That Coding Guy" },
  ],
  "Programming paradigms, Java strings and numeric types": [
    { youtube_id: "snALY16Iis0", title: "Procedural, Object Oriented and Functional Programming Explained | Coding with Tom" },
    { youtube_id: "Ntl3DxhyrQQ", title: "Useful string methods in Java! | Bro Code" },
    { youtube_id: "2SDFvqt6mkk", title: "Primitive Data Types (Java Tutorial) | Bill Barnum" },
  ],
  "Java program repair, casting and flowcharts": [
    { youtube_id: "H-r7pezMhMQ", title: "Java Tutorial 3 - Java Programming Errors - Syntax, Runtime and Logic Errors | Ken" },
    { youtube_id: "ey885eSgtmc", title: "5.13 : Widening and Narrowing — [Abdul Bari] Java Course | Hacktrickz" },
    { youtube_id: "rjZhWJlGulw", title: "Fundamentals of Programming - Flow Charts | GeeksforGeeks" },
  ],
  "SDLC, software processes and products": [
    { youtube_id: "i-QyW8D3ei0", title: "Software Development Lifecycle in 9 minutes! | Software Automation" },
    { youtube_id: "glwadLsKjhQ", title: "Software Development Models (Waterfall, Agile Scrum, Agile Kanban) | Our Kaleidoscope Journey" },
  ],
  "Requirements, UML and testing": [
    { youtube_id: "zCX-N1H8Vps", title: "Functional and Nonfunctional Requirements - Georgia Tech - Software Development Process | Udacity" },
    { youtube_id: "4emxjxonNRI", title: "UML use case diagrams: Everything you need to know | Lucid Software" },
    { youtube_id: "Nioj1TjaRKk", title: "Levels of Software Testing | TestingDocs" },
  ],
  "Feasibility, engineering roles and quality": [
    { youtube_id: "47ssXvPjIuY", title: "Systems Analysis & Design - Ch 1 - Feasibility Analysis | Jordan Barlow" },
    { youtube_id: "TWX2w1pUKQg", title: "Software Quality Attributes Explained for Beginners | Topictrick" },
  ],
  "Security goals, risk, least privilege and response": [
    { youtube_id: "RUZlNJR_szY", title: "What is the CIA triad and why is it important? | GRC Solutions" },
    { youtube_id: "130ioey4isw", title: "Principle of Least Privilege (POLP) Explained Simply | Heimdal®" },
    { youtube_id: "5WBwXyHooMA", title: "What Is Incident Response in Cybersecurity? CSIRT Roles, IRP, and Response Lifecycle Explained | Correlation One" },
  ],
  "Network models, firewalls and common threats": [
    { youtube_id: "3up1FsVRUfE", title: "The OSI Model and TCP/IP: Explained | CBT Nuggets" },
    { youtube_id: "kDEX1HXybrU", title: "What is a Firewall? | PowerCert Animated Videos" },
    { youtube_id: "7SMDOq_KxB0", title: "What Are The Most Common Cybersecurity Threats? | Global Insights 24" },
  ],
  "Cryptography, authentication and wireless security": [
    { youtube_id: "2MxbWGz-gKA", title: "Symmetric vs Asymmetric Encryption Explained: Public Key Cryptography Basics | PM Expert" },
    { youtube_id: "tFv101qURKE", title: "What is Multi-factor Authentication | HID" },
    { youtube_id: "WZaIfyvERcA", title: "WiFi (Wireless) Password Security - WEP, WPA, WPA2, WPA3, WPS Explained | PowerCert Animated Videos" },
  ],
  "Performance and the stored-program computer": [
    { youtube_id: "0DRMrOorfmE", title: "The Von Neumann architecture | mipalgu" },
    { youtube_id: "5ayaVunXFUY", title: "CPU Performance Parameters in COA: Average CPI, MIPS, and Execution Time | Engineering Funda" },
  ],
  "CPU registers and bitwise operations": [
    { youtube_id: "LO4ige_j1Ig", title: "Special-Purpose Registers (PC, ACC, MAR and MDR) | MrBrownCS" },
    { youtube_id: "igIjGxF2J-w", title: "Bitwise Operators and WHY we use them | Alex Hyett" },
  ],
  "Feasibility, fact-finding and information-system components": [
    { youtube_id: "47ssXvPjIuY", title: "Systems Analysis & Design - Ch 1 - Feasibility Analysis | Jordan Barlow" },
    { youtube_id: "thik0JWf8mc", title: "System Analysis ~ Fact Finding | Lim Jet Wee" },
    { youtube_id: "cPLR9cKM73U", title: "Components of Information Systems | The Learning Studio" },
  ],
  "Number representation, BCD and two’s complement": [
    { youtube_id: "7FQiRcLjgO0", title: "Number System Conversion: Binary, Octal, Hex | Kwickprep" },
    { youtube_id: "0rLiYpy2CqQ", title: "Binary Coded Decimal (BCD) Code | Neso Academy" },
    { youtube_id: "4qH4unVtJkE", title: "Twos complement: Negative numbers in binary | Ben Eater" },
  ],
  "Boolean algebra, truth tables and simplification": [
    { youtube_id: "kh1jlQD252Y", title: "Truth Table to Boolean Expression | Steven Miller" },
  ],
  "Logic gates and integrated circuits": [
    { youtube_id: "YjQSDgCDcYU", title: "Logic Gates, Boolean Logic & Truth Tables Explained | Webronaq" },
    { youtube_id: "UFHykNx4j5w", title: "Classification of ICs Based on Scale of Integration | SRS ECE ACADEMY" },
  ],
  "Hardware you can identify": [
    { youtube_id: "vG_qmtdBPTU", title: "Hardware vs. Software: Computer Science Basics | LearnFree" },
    { youtube_id: "IkH7qDaWzSU", title: "Hardware vs Software: What’s the Difference? | Begrepen be" },
  ],
  "How software directs hardware": [
    { youtube_id: "xnyFYiK2rSY", title: "How Computers Work: Hardware and Software | CodeAI" },
  ],
  "Bringing paper into a computer": [
    { youtube_id: "or8AcS6y1xg", title: "Optical Character Recognition (OCR) | IBM Technology" },
    { youtube_id: "MuJg7u6XM0E", title: "Input and Output Devices Explained | HOWlogy" },
  ],
  "Why graphics processors exist": [
    { youtube_id: "LfdK-v0SbGI", title: "GPUs: Explained | IBM Technology" },
    { youtube_id: "Axd50ew4pco", title: "CPU vs GPU: Simply Explained | TechPrep" },
  ],
  "Following sound through a system": [
    { youtube_id: "Ibrf6LHloGc", title: "Digital Audio Explained | Computer Science Lessons" },
    { youtube_id: "3N5kgvbUm6M", title: "How is sound converted to a digital signal? | Aperion Audio" },
  ],
  "Describe the system before building it": [
    { youtube_id: "b5tVT3n9aec", title: "Structured Anlysis Process Modeling (OO Systems Analysis Appendix A) | Brian Green" },
    { youtube_id: "P5tayiDr24A", title: "Data Flow Diagrams (DFDs) | MrBrownCS" },
  ],
  "Choose the system boundary": [
    { youtube_id: "-XYkPZp1po8", title: "Context Diagram and Diagram 0 | Programmer 2020" },
    { youtube_id: "YM1BDS3J1co", title: "1-03 External Entities on DFDs | Graham Mansfield (gdmAtStaffs)" },
  ],
  "Follow the movement of data": [
    { youtube_id: "P5tayiDr24A", title: "Data Flow Diagrams (DFDs) | MrBrownCS" },
    { youtube_id: "6VGTvgaJllM", title: "Data Flow Diagrams - What is DFD? Data Flow Diagram Symbols and More | SmartDraw" },
  ],
  "Processes transform information": [
    { youtube_id: "6VGTvgaJllM", title: "Data Flow Diagrams - What is DFD? Data Flow Diagram Symbols and More | SmartDraw" },
    { youtube_id: "P5tayiDr24A", title: "Data Flow Diagrams (DFDs) | MrBrownCS" },
  ],
  "Data stores connect activities over time": [
    { youtube_id: "P5tayiDr24A", title: "Data Flow Diagrams (DFDs) | MrBrownCS" },
    { youtube_id: "6VGTvgaJllM", title: "Data Flow Diagrams - What is DFD? Data Flow Diagram Symbols and More | SmartDraw" },
  ],
  "Give content meaningful structure": [
    { youtube_id: "X4sClFRMJ00", title: "HTML & CSS for Absolute Beginners: What is HTML? | Kevin Powell" },
  ],
  "Separate presentation from content": [
    { youtube_id: "gT0Lh1eYk78", title: "HTML, CSS, JavaScript Explained [in 4 minutes for beginners] | Danielle Thé" },
    { youtube_id: "DHGhFJZLKMs", title: "What is HTML, CSS, and JavaScript? | Tiff In Tech" },
  ],
  "The browser is a client": [
    { youtube_id: "hJHvdBlSxug", title: "How The Web Works - The Big Picture | Academind" },
    { youtube_id: "eesqK59rhGA", title: "The Http and the Web: Http Explained | The TechCave" },
  ],
  "The server answers requests": [
    { youtube_id: "eesqK59rhGA", title: "The Http and the Web: Http Explained | The TechCave" },
    { youtube_id: "xv0Be4QfkH0", title: "Web Application Architecture: Full Request-Response Lifecycle | ByteMonk" },
  ],
  "Read a resource address": [
    { youtube_id: "ucCNOn1MkEs", title: "What Is a URL? Parts of a URL Explained for Beginners | LearnFree" },
    { youtube_id: "fOCDhYi-5rQ", title: "What is a URL and its Components? Understanding how it works. | Computing & Coding" },
  ],
  "Simulation Languages and Their Applications": [
    { youtube_id: "op2IObLmNGY", title: "Modeling and Simulation Software Selection | MOSIMTEC" },
    { youtube_id: "UElJEW_cO10", title: "Simulation: General Purpose Simulation Software (GPSS) | RANJI RAJ" },
  ],
  "Understanding the library": [
    { youtube_id: "V3N3v9H0_mc", title: "GST 104 Module 1 Unit 1 Small: Types of Library | Obhajajie Juliet Inegbedion" },
    { youtube_id: "HEMSwFbsB_w", title: "Types of Libraries: The Concept of a Library | MyDan GST NOUN" },
  ],
  "Library-use instruction": [
    { youtube_id: "fLZJxa9qZs0", title: "User Education | Learning With Abid Hussain" },
    { youtube_id: "AReY5xkgJVk", title: "User Education and Information Literacy IGNOU BLIS Unit - 11 | E Gurukul LIS" },
  ],
  "Why information literacy matters": [
    { youtube_id: "7nJkcqXhmBc", title: "Why Information Literacy Matters Today | Kali College Librarian" },
    { youtube_id: "CGj-9l4khQo", title: "Introduction to Information Literacy | Greenley Library, SUNY Farmingdale State College" },
  ],
  "Functions and importance of libraries": [
    { youtube_id: "uV0K8jgddzo", title: "Library and You with Dr. (Mrs) Bola Atulomah, University Librarian Adeleke University Ede. | Library and You" },
    { youtube_id: "V3N3v9H0_mc", title: "GST 104 Module 1 Unit 1 Small: Types of Library | Obhajajie Juliet Inegbedion" },
  ],
  "Technical services": [
    { youtube_id: "1es4U7XlNrA", title: "LIBRARY CATALOGUING: Types | IGNOU BLIS, CLIS & MLIS : Bell Library" },
    { youtube_id: "Vq_nXCKqvvI", title: "Library of Congress Classification: How books are organized in Academic Libraries | Binghamton University Libraries" },
    { youtube_id: "FYD1S9lrHxo", title: "Library & Information Services - Bindery Services | UON Library & Information Services" },
  ],
  "Readers’ services": [
    { youtube_id: "P26eX4OozU0", title: "Unit 3 - Circulation Services | E Gurukul LIS" },
    { youtube_id: "_S7nmDX4KOA", title: "GST 104 Module 1 Unit 2 Small: Library Services | Obhajajie Juliet Inegbedion" },
  ],
  "History of libraries": [
    { youtube_id: "cfTy5tPUb84", title: "The History of Libraries | Somewhat Scientific" },
    { youtube_id: "r3GKoMBRHqc", title: "William Whyte on the History of Libraries | University of Oxford" },
  ],
  "Catalogues and information sources": [
    { youtube_id: "3vG4xtFwGQg", title: "Library catalog Basics | ISU Libraries" },
    { youtube_id: "6sylTfkjydE", title: "Types of Information Sources | CSUN University Library" },
  ],
  "Understand dialogue": [
    { youtube_id: "YJaeJz9jQU8", title: "What is Interreligious Dialogue? | KAICIID" },
    { youtube_id: "YuPTwxkLUvg", title: "Understanding Interfaith Dialogue: Bridging Faiths and Cultures | Speak Fluent English Now" },
  ],
  "Listen respectfully": [
    { youtube_id: "fsdBFEAO4Z4", title: "One Family/Two Faiths Part Two: Navigating Tough Conversations | Freedom Forum" },
    { youtube_id: "PbKfe583xrs", title: "What is Active Listening? (Easy Explanation) | Helpful Professor Explains!" },
  ],
  "Find common ground": [
    { youtube_id: "7JGNPX3b5LQ", title: "To narrow toxic divides, students build bridges between faiths | PBS NewsHour" },
  ],
  "Keep topic and claim distinct": [
    { youtube_id: "MlB64xRFntI", title: "Religion and Mental Health | Tanenbaum" },
  ],
  "Examine digital religious life": [
    { youtube_id: "Mu2zBeeLIEA", title: "Digital Religion: Technology Reshaping Religious Practices and Communities | RSIS NTU" },
  ],
  "Arguments about the existence of God": [
    { youtube_id: "vS1H2IkzCh4", title: "4 Arguments for the Existence of God | The Generalist Papers" },
    { youtube_id: "TgisehuGOyY", title: "Aquinas & the Cosmological Arguments: Crash Course Philosophy | CrashCourse" },
    { youtube_id: "s06w4pXvUyk", title: "The Teleological Argument (Argument for the Existence of God) | Philosophy Vibe" },
  ],
  "Levels of cognitive, affective and psychomotor learning": [
    { youtube_id: "rKKGJjRkvXY", title: "Cognitive, Affective, and Psychomotor domains of learning Head, Heart, and Hands | Alisha Cordell" },
    { youtube_id: "NjOa6l4GFJA", title: "Bloom's Taxonomy In 5 Minutes | Simplilearn" },
  ],
  "Head, heart and hand": [
    { youtube_id: "rKKGJjRkvXY", title: "Cognitive, Affective, and Psychomotor domains of learning Head, Heart, and Hands | Alisha Cordell" },
  ],
  "Socrates, Plato and Aristotle": [
    { youtube_id: "WXchccLf1Vo", title: "Plato’s Philosophy of Education | PHILO-notes" },
    { youtube_id: "MVAQVAaBAbc", title: "Aristotle's Philosophy of Education: Key Concepts | PHILO-notes" },
  ],
  "Augustine, Locke, Rousseau and Kant": [
    { youtube_id: "RR7X_8tw15A", title: "The Educational Wisdom of St. Augustine of Hippo | Memoria Press" },
    { youtube_id: "ycS4AUIPtiQ", title: "John Locke: Educating Clearly Thinking Minds | Sprouts" },
    { youtube_id: "6jEd7GtpVlY", title: "Rousseau’s Philosophy of Education | PHILO-notes" },
    { youtube_id: "nsgAsw4XGvU", title: "PHILOSOPHY: Immanuel Kant | The School of Life" },
  ],
  "Dewey, Montessori, Gardner and Noddings": [
    { youtube_id: "KRgNg--JXog", title: "John Dewey’s Philosophy of Education: Key Concepts | PHILO-notes" },
    { youtube_id: "7VrXKzpTfZw", title: "Montessori Education 101: How it Works (5 Key Features) | Helpful Professor Explains!" },
    { youtube_id: "QWDDdIhcKH0", title: "Unlocking Howard Gardner's Multiple Intelligences | Learning the Social Sciences" },
    { youtube_id: "5moQUxiq6tA", title: "Caring in education (Nel Noddings' perspective) | Dr. Yu-Ling Lee" },
  ],
  "Idealism and the education of the mind": [
    { youtube_id: "cFY2zaQ39c0", title: "IDEALISM PHILOSOPHY OF EDUCATION | Jessie Roces Agudo Ed.D" },
  ],
  "Realism, inquiry and faith and reason": [
    { youtube_id: "tDWzUpjvDnM", title: "What is Realism in Education? | PHILO-notes" },
  ],
  "Philosophy and its branches": [
    { youtube_id: "i_oD6Tq8VbQ", title: "Branches of Philosophy | maximilian kikwembe" },
  ],
  "Functions of philosophy and philosophical inquiry": [
    { youtube_id: "3xmHBTCwyH4", title: "Philosophy of Education | EduVibes" },
  ],
  "Speculative, prescriptive and analytic modes": [
    { youtube_id: "Vp7TWFB3rYM", title: "Styles of Philosophy: Speculative, Prescriptive & Analytical Philosophy Explained | Future Scholars Network" },
    { youtube_id: "WreOso33KRs", title: "STYLES OF PHILOSOPHY, SPECULATIVE PHILOSOPHY, Prescriptive PHILOSOPHY, ANALYTICAL PHILOSOPHY | Zone of Education" },
  ],
  "Truth, knowledge and sources of understanding": [
    { youtube_id: "aTPIFNJlwXc", title: "Epistemology: Three types of knowledge, Three theories of Truth | Richard Hammerud" },
  ],
  "Logical connectives and common fallacies": [
    { youtube_id: "tFsruOWUywc", title: "Negation, conjunction, and disjunction | Douglas Weathers" },
    { youtube_id: "vA_lM-2fpW0", title: "Logical Fallacies Explained | Alexander Lyon Communication Coach" },
  ],
  "Learning as process and outcome": [
    { youtube_id: "cgPgaGWs9HQ", title: "What is Learning in Psychology? | PsychoTech™ Dr Subodh Kumar" },
    { youtube_id: "xRHD_yJI_5k", title: "Introduction to Learning Process - How to Improve Learning skills - Learn Psychology in 5 Minutes | Five Minute Learnings" },
  ],
  "Behaviourism and conditioning": [
    { youtube_id: "xvVaTy8mQrg", title: "Behaviorism: Pavlov, Watson, and Skinner | Alana Snow" },
  ],
  "Cognitive learning: Piaget, Bruner and Gagne": [
    { youtube_id: "IhcgYgx7aAA", title: "Piaget's Theory of Cognitive Development | Sprouts" },
    { youtube_id: "rZfAsbhfL_Y", title: "Bruner’s 3 Steps of Learning in a Spiral Curriculum | Sprouts" },
    { youtube_id: "cBdfqugeDgM", title: "Gagne's Nine Events of Instruction with Examples | Dr Chris Tuffnell - Education Consultant" },
  ],
  "Humanistic learning and learner autonomy": [
    { youtube_id: "uMGRWVXyrqg", title: "HUMANISTIC LEARNING THEORY: OVERVIEW | Dr. Andy Johnson" },
    { youtube_id: "UrH2e4POIy0", title: "Humanistic Learning Theory: The Ultimate Learner-First Approach | Growth Engineering" },
  ],
  "Bandura and observational learning": [
    { youtube_id: "tGiVkzqwNdA", title: "Bandura’s Social Learning Theory and Its Uses in the Classroom | PHILO-notes" },
  ],
  "Constructivism and collaborative meaning": [
    { youtube_id: "F4BWpJ85jys", title: "Constructivism in Education | PHILO-notes" },
    { youtube_id: "IMXjika5c-Y", title: "Constructivism Learning Theory Explained! | Lindsay O'Neill, MLIS, EdD" },
  ],
  "How philosophy shapes education": [
    { youtube_id: "bFdbxmkKOb8", title: "Idealism, Realism, Pragmatism, and Existentialism | JOBELATION" },
  ],
  "Biblical foundations of education": [
    { youtube_id: "NiIgMu15HeE", title: "Chapter 1 - Source and Aim of True Education | EllenWhiteAudio - English" },
  ],
  "Character, service and independent thought": [
    { youtube_id: "F-olPT79cgA", title: "Does Seventh-day Adventist Education Make a Difference? | Seventh-day Adventist Church" },
  ],
  "Christian curriculum and educational settings": [
    { youtube_id: "bTM-qZ4djrs", title: "Biblical Integration in Lesson Plans and in Life | The King's Academy, WPB, FL" },
    { youtube_id: "T_gL20A93yc", title: "Education _Chapter 6_Illustrations: The Schools of the Prophet | Eil -Ju (Jimmy Ketraban)" },
  ],
  "Teachers, diligence and discernment": [
    { youtube_id: "7HlN9tWgElk", title: "When Education Becomes Ministry | Teacher Edition Podcast" },
    { youtube_id: "yIqEjnwAQxY", title: "What is Christian Diligence? | Concordia Publishing House" },
    { youtube_id: "teQkvGsGmU0", title: "Discernment: Spiritual Discernment | Straight Truth Podcast" },
  ],
  "Education as whole-person development": [
    { youtube_id: "W_BtTWZ4BG0", title: "Chapter 50 - What Comprises True Education? | Ants Talents - Family & Health Ministries" },
  ],
  "Learning domains and educational aims": [
    { youtube_id: "rKKGJjRkvXY", title: "Cognitive, Affective, and Psychomotor domains of learning Head, Heart, and Hands | Alisha Cordell" },
  ],
  "Formal, informal and non-formal education": [
    { youtube_id: "IhD5uVlGHmM", title: "Types of education : Formal , Non-formal , Informal education | English Mogador" },
  ],
  "Education, training and transferable skills": [
    { youtube_id: "nM-fhgNEk08", title: "The Difference Between Training and Education | Strategic Enhancement Group" },
    { youtube_id: "y74DwMI8ZrE", title: "Learning, Training and Development Defined | GreggU" },
  ],
  "The French alphabet and vowel letters": [
    { youtube_id: "OGkbK9-_BRE", title: "The french alphabet with Learn French With Alexa ! :) | Learn French With Alexa" },
    { youtube_id: "zzGVV5fG6Ec", title: "The French alphabet for beginners | The perfect French with Dylane" },
  ],
  "Recognizing French accents": [
    { youtube_id: "UCHUqDZAOnQ", title: "THE FRENCH ALPHABET ACCENTS | appolonieleontine" },
  ],
  "Oral vowels and contrasting spellings": [
    { youtube_id: "0mC2zRtx8h8", title: "Vowel Sounds in French (Learn French With Alexa) | Learn French With Alexa" },
    { youtube_id: "Ihh8xoLXrrU", title: "The Right Way to Pronounce French Vowel Sounds | Learn French with Lexie" },
  ],
  "Nasal vowels and semi-vowels": [
    { youtube_id: "fhP860SDsgE", title: "Learn French Nasal Vowels The Easy Way | Learn French with Lexie" },
    { youtube_id: "rLjbW6XzKPE", title: "FRENCH PRONUNCIATION : the semi-vowels. Les semi-voyelles [j], [ɥ], [w] | Irwin's French Class" },
  ],
  "Greetings and asking how someone is": [
    { youtube_id: "hd0_GZHHWeE", title: "French Greetings (French Essentials Lesson 1) | Learn French With Alexa" },
  ],
  "Introducing yourself and asking names": [
    { youtube_id: "_4N46dVx9nE", title: "Learn French - How to Introduce Yourself in French | Learn French with FrenchPod101.com" },
    { youtube_id: "WzK4MAcNa9c", title: "Se présenter: How to introduce yourself in French | Rapide French" },
  ],
  "Expressing age with avoir": [
    { youtube_id: "QB8jMm9GHBs", title: "Quel âge as-tu ? / Quel âge avez-vous? - \"How old are you?\" - Coffee Break French To Go Episode 4 | Coffee Break Languages" },
    { youtube_id: "sA82J16mNfU", title: "Avoir (to have) — Present Tense (French verbs conjugated by Learn French With Alexa) | Learn French With Alexa" },
  ],
  "Talking about where someone lives": [
    { youtube_id: "jmviNe9zqzE", title: "Où habites-tu ? / Où habitez-vous ? - \"Where do you live?\" - Coffee Break French To Go Episode 3 | Coffee Break Languages" },
    { youtube_id: "1J6qwVtYN0Q", title: "J'habite à, en, au, aux | French Circles Club" },
  ],
  "Countries and nationality agreement": [
    { youtube_id: "ZD5m9GlCRUg", title: "French Nationalities Masculine And Feminine - 80+ COUNTRIES FrenchLearner | FrenchLearner" },
    { youtube_id: "ie0vc6UzNgk", title: "Beginner: Nationality / Les nationalités | EasyToLearn French" },
  ],
  "Professions and days of the week": [
    { youtube_id: "C3nQDGEXqpw", title: "How To Talk About Your Jobs in French - Les métiers | The perfect French with Dylane" },
    { youtube_id: "zJm7xRdxZV0", title: "Learn the 7 Days of the Week in French | 3 Minute Languages" },
  ],
  "Articles and possessives in everyday French": [
    { youtube_id: "054MD3i3RDE", title: "French Definite Article / How to say THE in French (French Essentials Lesson 7) | Learn French With Alexa" },
    { youtube_id: "mikQZVl13VY", title: "The French Possessive Adjectives - Mon Ma Mes // French Grammar Course // Lesson 10 | The perfect French with Dylane" },
  ],
  "Subject pronouns and common present-tense verbs": [
    { youtube_id: "8LBvMfR7fWc", title: "French Subject Pronouns (French Essentials Lesson 9) | Learn French With Alexa" },
    { youtube_id: "j3gqgpxxtqI", title: "Group 1 Regular French Verbs ending in \"ER\" (Present Tense) | Learn French With Alexa" },
    { youtube_id: "84olv0BM4oY", title: "Être & Avoir (French Essentials Lesson 10) | Learn French With Alexa" },
  ],
  "Oxidation numbers and proton donors": [
    { youtube_id: "iSAwDJTLIKY", title: "How to Find Oxidation Numbers (Rules and Examples) | Wayne Breslyn (Dr. B.)" },
    { youtube_id: "NNXvokAcSuE", title: "Acids and Bases, pH and pOH | Professor Dave Explains" },
  ],
  "Acid strength pH and buffers": [
    { youtube_id: "FOgZgMBbnXM", title: "GCSE Chemistry - Strong Acids & Weak Acids | Cognito" },
    { youtube_id: "jdmHjFp_35I", title: "Acid-Base Equilibria and Buffer Solutions | Professor Dave Explains" },
  ],
  "Atomic number isotopes and ions": [
    { youtube_id: "5PyVoMnRTlQ", title: "Nuclide Symbols: Atomic Number, Mass Number, Ions, and Isotopes | Professor Dave Explains" },
  ],
  "Orbitals and electron capacity": [
    { youtube_id: "Aoi4j8es4gQ", title: "Quantum Numbers, Atomic Orbitals, and Electron Configurations | Professor Dave Explains" },
  ],
  "Ionic and covalent bonding": [
    { youtube_id: "S_k0kr2eZSQ", title: "Introduction to Ionic Bonding and Covalent Bonding | The Organic Chemistry Tutor" },
  ],
  "Gas laws and absolute temperature": [
    { youtube_id: "robEY-idcLU", title: "Kinetic Molecular Theory and the Ideal Gas Laws | Professor Dave Explains" },
    { youtube_id: "W2g2iP83JoI", title: "Gas Law Formulas and Equations - College Chemistry Study Guide | The Organic Chemistry Tutor" },
  ],
  "Dynamic equilibrium and catalysts": [
    { youtube_id: "5rC6f_P_A48", title: "GCSE Chemistry - Reversible Reactions & Dynamic Equilibrium (2027/28 exams) | Cognito" },
    { youtube_id: "bNcTt3l3Q8k", title: "Le Chatelier's Principle | The Organic Chemistry Tutor" },
  ],
  "Heat enthalpy and Gibbs energy": [
    { youtube_id: "bp389WSTplY", title: "Entropy, Enthalpy, & Gibbs Free Energy - Chemistry Spontaneity Formulas | The Organic Chemistry Tutor" },
    { youtube_id: "8N1BxHgsoOw", title: "The Laws of Thermodynamics, Entropy, and Gibbs Free Energy | Professor Dave Explains" },
  ],
  "Electrodes and electrolysis": [
    { youtube_id: "HVV1KNmJWh4", title: "Electrolytic vs Galvanic (Voltaic) Cell | Leah4sci MCAT" },
    { youtube_id: "2VT5rl8P84M", title: "Electrochemistry | Professor Dave Explains" },
  ],
  "From input to instructions": [
    { youtube_id: "xnyFYiK2rSY", title: "How Computers Work: Hardware and Software | CodeAI" },
    { youtube_id: "v97HAhwQMj8", title: "The Fetch Decode Execute Cycle | Too Tall Productions" },
  ],
  "Turning data into information": [
    { youtube_id: "ytkVmSlkPeI", title: "What's the difference between data and information? | Labour Market Information Council" },
  ],
  "Where calculations happen": [
    { youtube_id: "GtVDTp826DE", title: "CPU Architecture Explained | BitLemon" },
  ],
  "Recognising input devices": [
    { youtube_id: "MuJg7u6XM0E", title: "Input and Output Devices Explained | HOWlogy" },
    { youtube_id: "PpYTE90Q5Cc", title: "Input vs. Output Device: Difference Between Input and Output Devices | Tutoring Hour" },
  ],
  "How CPU operations are coordinated": [
    { youtube_id: "Z5JC9Ve1sfI", title: "The Fetch-Execute Cycle: What's Your Computer Actually Doing? | Tom Scott" },
    { youtube_id: "v97HAhwQMj8", title: "The Fetch Decode Execute Cycle | Too Tall Productions" },
  ],
  "Define the problem first": [
    { youtube_id: "UFc-RPbq8kg", title: "Problem-Solving for Developers - A Beginner's Guide | Fireship" },
  ],
  "Plan the solution in steps": [
    { youtube_id: "kM9ASKAni_s", title: "Computer Science Basics: Algorithms | LearnFree" },
    { youtube_id: "DiVVsPouDRs", title: "Algorithm, Pseudo Code and Flow Chart | Understand Tech Here" },
  ],
  "Understand abstraction": [
    { youtube_id: "pOS04sRrVQM", title: "Abstraction in Computing Explained | PyFi" },
    { youtube_id: "bUWCD45qniA", title: "Low-Level vs High-Level Programming Languages | CSRocks" },
  ],
  "Turn the plan into a program": [
    { youtube_id: "6itp1aY9zyc", title: "What is Algorithm , Pseudocode, Program ? With Differences | Dilip kumar Gangwar" },
    { youtube_id: "lhELGQAV4gg", title: "Flow of Program - Flowcharts & Pseudocode | Kunal Kushwaha" },
  ],
  "Choose the translation tool": [
    { youtube_id: "9htarQnWAXg", title: "What is a programming language? Compiler vs Interpreter and Low level vs High level language | Automation Avenue" },
    { youtube_id: "uFIt2GfCsYU", title: "High-Level and Low-Level Programming Languages | MrBrownCS" },
  ],
  "Programming and the Java platform": [
    { youtube_id: "s7UgQ7_1KQY", title: "JDK JRE JVM in Java | Telusko" },
  ],
  "Programming paradigms and structured control": [
    { youtube_id: "snALY16Iis0", title: "Procedural, Object Oriented and Functional Programming Explained | Coding with Tom" },
    { youtube_id: "PdN4CFykDTY", title: "Loops in Java with examples | Amit Thinks" },
  ],
  "Variables, types, constants and identifiers": [
    { youtube_id: "2SDFvqt6mkk", title: "Primitive Data Types (Java Tutorial) | Bill Barnum" },
    { youtube_id: "1C9f4mqDDlY", title: "Identifiers in Java | Neso Academy" },
  ],
  "Expressions, operators and assignment": [
    { youtube_id: "R7Y6HmaacFs", title: "Java Beginner Course - Arithmetic, Operators, and Expressions | That Coding Guy" },
  ],
  "Keyboard input and console output": [
    { youtube_id: "1n-_ZNM5SLc", title: "Scanner Class (Java Tutorial) | Bill Barnum" },
    { youtube_id: "GJaTDGh_duI", title: "Getting input from console with Scanner - Java Tutorial | betacoding" },
  ],
  "Selection and loops": [
    { youtube_id: "yvWnj_HfG6s", title: "If Else Statement In Java Tutorial | Alex Lee" },
    { youtube_id: "PdN4CFykDTY", title: "Loops in Java with examples | Amit Thinks" },
  ],
  "Programming errors and debugging": [
    { youtube_id: "H-r7pezMhMQ", title: "Java Tutorial 3 - Java Programming Errors - Syntax, Runtime and Logic Errors | Ken" },
  ],
  "Arrays and array processing": [
    { youtube_id: "9dr2mHYYoug", title: "Learn Java arrays in 9 minutes! | Bro Code" },
  ],
  "Strings and string processing": [
    { youtube_id: "Ntl3DxhyrQQ", title: "Useful string methods in Java! | Bro Code" },
  ],
  "Methods and pass-by-value": [
    { youtube_id: "cCgOESMQe44", title: "Methods in Java Tutorial | Alex Lee" },
    { youtube_id: "-5NC5_sI-vQ", title: "Java is ALWAYS Pass By Value. Here's Why | Coding with John" },
  ],
  "Classes, objects and encapsulation": [
    { youtube_id: "szZgKyDKL7s", title: "Using Java Classes and Objects | Bill Barnum" },
    { youtube_id: "eboNNUADeIc", title: "Java encapsulation | Bro Code" },
  ],
  "Constructors": [
    { youtube_id: "cOMGgILRP-E", title: "Mastering Constructors in Java | Dev Portal" },
  ],
  "Inheritance": [
    { youtube_id: "Zs342ePFvRI", title: "Java inheritance | Bro Code" },
  ],
  "Runtime polymorphism": [
    { youtube_id: "jhDUxynEQRI", title: "Java Polymorphism Fully Explained In 7 Minutes | Coding with John" },
  ],
  "Searching algorithms": [
    { youtube_id: "sSYQ1H9-Vks", title: "Linear search vs Binary search | Techdose" },
    { youtube_id: "hDn8iOc30Tk", title: "Binary Search Algorithm - Computerphile | Computerphile" },
  ],
  "Sorting algorithms": [
    { youtube_id: "q1QNyD7pq5U", title: "Sorting Algorithms (Bubble, Merge & Insertion) - OCR GCSE (J277) 9-1 Computer Science | Mr Moore Computer Science" },
    { youtube_id: "rbbTd-gkajw", title: "10 Sorting Algorithms Easily Explained | Coding with Lewis" },
  ],
  "A class describes a kind of object": [
    { youtube_id: "8CMHkQjUNIk", title: "Using Classes & Objects (Java Tutorial)* | Bill Barnum" },
    { youtube_id: "m_MQYyJpIjg", title: "Fundamental Concepts of Object Oriented Programming | Computer Science Lessons" },
  ],
  "An object is an individual instance": [
    { youtube_id: "szZgKyDKL7s", title: "Using Java Classes and Objects | Bill Barnum" },
    { youtube_id: "HtH8bjo1Cp4", title: "UML object diagram tutorial: How to build your own with Lucidchart | Lucid Software" },
  ],
  "Keep related data and operations together": [
    { youtube_id: "pTB0EiLXUC8", title: "Object-Oriented Programming, Simplified | Programming with Mosh" },
    { youtube_id: "eboNNUADeIc", title: "Java encapsulation | Bro Code" },
  ],
  "Fields hold state": [
    { youtube_id: "pDy4Y6Nkz3w", title: "[2.2] Fields & Methods | Lauren Himbeault" },
    { youtube_id: "wIiZ-7sgq50", title: "Java Fields (Class Variables & Instance Variables)* | Bill Barnum" },
  ],
  "Methods describe behaviour": [
    { youtube_id: "_oU5B-0q0HA", title: "Instance Methods for Java Classes - Method that belongs to an Object - APPFICIAL | Appficial" },
    { youtube_id: "pDy4Y6Nkz3w", title: "[2.2] Fields & Methods | Lauren Himbeault" },
  ],
  "Propositions and logical connectives": [
    { youtube_id: "AVl3wK2yTEc", title: "Propositional Logic: The Complete Crash Course | TrevTutor" },
  ],
  "Truth tables, tautology, contradiction and contingency": [
    { youtube_id: "CGpgrF415ro", title: "Tautology, Contradiction, and Contingency | THE GATEHUB" },
    { youtube_id: "8qD15X3LwrI", title: "Tautology vs contradiction! (7 examples with truth table) | bprp math basics" },
  ],
  "Equivalences, conditionals and normal forms": [
    { youtube_id: "AVl3wK2yTEc", title: "Propositional Logic: The Complete Crash Course | TrevTutor" },
    { youtube_id: "-51x8nucyT0", title: "Converse, Inverse & Contrapositive Explained | Tambuwal Maths Class" },
    { youtube_id: "2cgHa02s_SA", title: "Conjunctive Normal Form (CNF) and Disjunctive Normal Form (DNF) | TrevTutor" },
  ],
  "Predicates, quantifiers and their negations": [
    { youtube_id: "gyoqX0W-NH4", title: "PREDICATE LOGIC and QUANTIFIER NEGATION - DISCRETE MATHEMATICS | TrevTutor" },
  ],
  "Sets, notation, cardinality and types": [
    { youtube_id: "EVxj74MRyis", title: "Set theory lesson 2 - subset, empty set, finite/infinite set, equal/equivalent set, cardinality. | Eddie (the Magic Monk)" },
    { youtube_id: "E9pAmOJs-i4", title: "Elementary Set Theory in 49 minutes | Dennis Davis" },
  ],
  "Set operations, power sets and products": [
    { youtube_id: "4TlCToZZ5gA", title: "SET OPERATIONS - DISCRETE MATHEMATICS | TrevTutor" },
    { youtube_id: "GpKCXJanswk", title: "Power Sets, Cartesian Products and Cardinality | Jay Cummings" },
  ],
  "Set identities and Venn diagrams": [
    { youtube_id: "NRJQn1AMik8", title: "Set Theory : De Morgan's law: Part 1: Venn Diagram | MathsSmart" },
    { youtube_id: "I7FJfjq4Wuk", title: "Discrete Mathematics - Lecture 4 - Set Identities | Jyrko Correa" },
  ],
  "Relations and relation properties": [
    { youtube_id: "FI6j5QZNVx0", title: "RELATIONS - DISCRETE MATHEMATICS | TrevTutor" },
    { youtube_id: "53_cwIT7jpk", title: "Properties of Relations in Discrete Math (Reflexive, Symmetric, Transitive, and Equivalence) | Intermation" },
  ],
  "Functions, injection, surjection and bijection": [
    { youtube_id: "bZred_Ksz2k", title: "INJECTIVE, SURJECTIVE, and BIJECTIVE FUNCTIONS - DISCRETE MATHEMATICS | TrevTutor" },
  ],
  "Function composition, inverse and inverse-images": [
    { youtube_id: "aQefXelCN5Y", title: "Inverse Functions and Composition of Functions (2.3.3) | SawFin Mathematics" },
    { youtube_id: "rHZWGYX7WT0", title: "Functions (inverses and preimages/inverse images) | Andrew McCrady" },
  ],
  "Proof by contrapositive": [
    { youtube_id: "X-hJ7krLBn0", title: "PROOF by CONTRAPOSITION - DISCRETE MATHEMATICS | TrevTutor" },
  ],
  "Proof by contradiction": [
    { youtube_id: "b-kFWP9a2tw", title: "Proof by Contradiction (1.7.3) | SawFin Mathematics" },
  ],
  "Proof by cases": [
    { youtube_id: "dheuJkuSNyI", title: "Proof by Cases (1.8.1) | SawFin Mathematics" },
    { youtube_id: "QjvQQMaoKyQ", title: "[Discrete Mathematics] Proof by Cases Examples | TrevTutor" },
  ],
  "Sequences: arithmetic, geometric and Fibonacci": [
    { youtube_id: "x2Ul4NtyoHw", title: "Introduction to Sequences (2.4.1) | SawFin Mathematics" },
    { youtube_id: "a_WmrquBEGI", title: "The Fibonacci Sequence: Algebra Explained | FriendlyTheorem" },
  ],
  "Summation notation and arithmetic/geometric series": [
    { youtube_id: "w9zIex42wnY", title: "Summations and Sigma Notation (2.4.3) | SawFin Mathematics" },
    { youtube_id: "Tj89FA-d0f8", title: "Sequences and Series (Arithmetic & Geometric) Quick Review | Mario's Math Tutoring" },
  ],
  "Principle of mathematical induction": [
    { youtube_id: "GdM_iA1Zek4", title: "Intro to Mathematical Induction | Dr. Trefor Bazett" },
  ],
  "Principle of inclusion and exclusion": [
    { youtube_id: "YlKDp03Kg68", title: "The Principle of Inclusion-Exclusion (8.5.1) | SawFin Mathematics" },
  ],
  "Fundamental counting principle and permutations": [
    { youtube_id: "XJnIdRXUi7A", title: "Permutations and Combinations Tutorial | The Organic Chemistry Tutor" },
  ],
  "Combinations, repetition and selections": [
    { youtube_id: "XJnIdRXUi7A", title: "Permutations and Combinations Tutorial | The Organic Chemistry Tutor" },
  ],
  "Binomial theorem and coefficients": [
    { youtube_id: "s19dWIHficY", title: "Binomial Theorem Expansion, Pascal's Triangle, Finding Terms & Coefficients, Combinations, Algebra 2 | The Organic Chemistry Tutor" },
    { youtube_id: "m8TsPMfcasI", title: "The Binomial Theorem (6.4.1) | SawFin Mathematics" },
  ],
  "Probability, experiments and sample spaces": [
    { youtube_id: "SkidyDQuupA", title: "Introduction to Probability, Basic Overview - Sample Space, & Tree Diagrams | The Organic Chemistry Tutor" },
  ],
  "Discrete probability distributions": [
    { youtube_id: "3dxZD_RnGGg", title: "An introduction to the Bernoulli and binomial distributions | Ben Lambert" },
    { youtube_id: "jmqZG6roVqU", title: "An Introduction to the Poisson Distribution | jbstatistics" },
    { youtube_id: "zq9Oz82iHf0", title: "An Introduction to the Geometric Distribution | jbstatistics" },
  ],
  "Conditional probability": [
    { youtube_id: "TJcAJa-90Fk", title: "Conditional probability with two-way tables | Dr Adam T" },
  ],
  "Bayes’ theorem and total probability": [
    { youtube_id: "OByl4RJxnKA", title: "Bayes' Theorem of Probability With Tree Diagrams & Venn Diagrams | The Organic Chemistry Tutor" },
    { youtube_id: "UzEPJEQF4W0", title: "The Law of Total Probability | Steve Brunton" },
  ],
  "Identify a proposition": [
    { youtube_id: "c4bhxylX_jI", title: "Logic 1 - Propositons, Connectives & Truth Tables | Glen Gray" },
  ],
  "AND requires both": [
    { youtube_id: "tFsruOWUywc", title: "Negation, conjunction, and disjunction | Douglas Weathers" },
  ],
  "Inclusive OR allows either or both": [
    { youtube_id: "HCAtbG97msI", title: "Propositional Logic Operations - The Basics | Intermation" },
  ],
  "NOT reverses truth": [
    { youtube_id: "tFsruOWUywc", title: "Negation, conjunction, and disjunction | Douglas Weathers" },
  ],
  "Check every assignment for a tautology": [
    { youtube_id: "8qD15X3LwrI", title: "Tautology vs contradiction! (7 examples with truth table) | bprp math basics" },
    { youtube_id: "CGpgrF415ro", title: "Tautology, Contradiction, and Contingency | THE GATEHUB" },
  ],
  "CIA triad and severity of a live-system breach": [
    { youtube_id: "RUZlNJR_szY", title: "What is the CIA triad and why is it important? | GRC Solutions" },
  ],
  "Authentication, authorization and access control": [
    { youtube_id: "8mJTmya_O_8", title: "Authentication vs Authorization Explained Simply | Drewity" },
    { youtube_id: "QCwsBVjUgUw", title: "Identification, Authentication, and Authorization in Access Control | Full IT Operations Courses" },
  ],
  "Separation of duties (SoD)": [
    { youtube_id: "Jm4teozx2gk", title: "Separation of Duties Explained | Cybersecurity Dojo" },
    { youtube_id: "QcXp-pAxeJQ", title: "Understanding the Principle of Least Privilege and Segregation of Duties | Securiix" },
  ],
  "Fault, error and failure": [
    { youtube_id: "gQXGp0CVOYo", title: "Difference between bug, defect, fault, error, and failure - explained with example | Software Testing Tips and Tricks" },
  ],
  "Complete mediation and rechecking permissions": [
    { youtube_id: "Yw4qGYBTweg", title: "Complete Mediation - Secure Design Principle | CyberPlatter" },
  ],
  "TOCTOU and race conditions": [
    { youtube_id: "dTBItqNcc4o", title: "Time of Check/ Use (TOC/TOU) Attack - Race Condition | Cyber Security Entertainment" },
    { youtube_id: "B1T7aq1R3jU", title: "TOC/TOU Attack: Cybersecurity's Sneaky Race Condition! | PM Expert" },
  ],
  "Least privilege and privilege creep": [
    { youtube_id: "130ioey4isw", title: "Principle of Least Privilege (POLP) Explained Simply | Heimdal®" },
  ],
  "Economy of mechanism: keep security simple": [
    { youtube_id: "LUW8FCTgS2I", title: "Security Design Principles | Codific" },
    { youtube_id: "CLHX9S_p-5Q", title: "8.01 - Design Principles of Security | Darshan University" },
  ],
  "Open design, obscurity and Kerckhoffs": [
    { youtube_id: "xsyXWG5wvrs", title: "Quickie: Kerckhoffs's Principle | Shane Killian" },
    { youtube_id: "A_WaEuJHwVM", title: "Security Through Obscurity - Cyber Security Concepts | Cyber Bunee" },
  ],
  "Threat agent, threat, vulnerability and risk": [
    { youtube_id: "zAo7iVPb2mI", title: "Cybersecurity Risk vs Threat vs Vulnerability | Cybersecurity Dojo" },
    { youtube_id: "aSqnlR1S0x4", title: "Threat vs Vulnerability vs Risk Explained | Shield Spectrum" },
  ],
  "Risk treatments: accept, mitigate, transfer, avoid": [
    { youtube_id: "WtOiHg02HSU", title: "4 Ways to Treat Risk | KirkpatrickPrice" },
  ],
  "Defense in depth and types of control": [
    { youtube_id: "ECoIQUM1-XA", title: "Understanding Defense in Depth in Cybersecurity | Cybersecurity Dojo" },
    { youtube_id: "1-o30HHSH4c", title: "Defense in Depth in Information Security | Prabh Nair" },
  ],
  "SPOF, redundancy and failover models": [
    { youtube_id: "5789-4vh9ds", title: "Redundancy Explained: Removing Single Points of Failure in System Design | Bikki Mahato" },
    { youtube_id: "d-Bfi5qywFo", title: "Active-Active vs Active-Passive Cluster to Achieve High Availability in Scaling Systems | Hussein Nasser" },
  ],
  "Fail-safe defaults: fail open vs fail closed": [
    { youtube_id: "D9ftuzQjqbY", title: "Fail Open, Fail Secure, and Fail Safe | Phil Anderson" },
    { youtube_id: "ITu4dLo3a68", title: "Fail-Open vs Fail-Closed Explained Simply | Techdose Engineering" },
  ],
  "Understanding cybercrime": [
    { youtube_id: "Rhx5lIgXq7Y", title: "What is Cybercrime (in eleven minutes) | John T. Bandler" },
    { youtube_id: "X7kFAy1E8Jw", title: "What is Cybercrime? An Introduction | Eye on Tech" },
  ],
  "Computers as targets, tools and evidence": [
    { youtube_id: "gU7AYmWv7ts", title: "Cybercrime, explained | Group-IB" },
    { youtube_id: "3GDZ4BRMDsY", title: "Why is digital evidence so important? | UNODC - United Nations Office on Drugs and Crime" },
  ],
  "Types of cybercrime": [
    { youtube_id: "38RZdFK7Prg", title: "Types Of Cybercrime In Cyber Security | Simplilearn" },
    { youtube_id: "Hf_eA0GHhHI", title: "What Are the Different Types of Cybercrimes? | Waqas Tech Videos" },
  ],
  "Threats to critical infrastructure": [
    { youtube_id: "DKncCbhbT4Y", title: "Securing Critical Infrastructure: What makes our critical infrastructure vulnerable? | mitrecorp (The MITRE Corporation)" },
    { youtube_id: "n6kZ-_yTjEk", title: "Cyber Security for Critical Infrastructure | Texas Public Policy Foundation" },
  ],
  "Perpetrators, motivation and social engineering": [
    { youtube_id: "G-Hj9H4_cas", title: "Threat Actors & Social Engineering for Security+ SY0-701: Who Attacks You and How | Skillthropic - Cybersecurity Study Guides" },
    { youtube_id: "hHMoTAxOlb0", title: "Social Engineering Explained: How Hackers Exploit the Human Layer | Joshua Moses Cybertrace Foundation" },
  ],
  "Entrepreneurship and value creation": [
    { youtube_id: "u-CXH19u-hE", title: "LECTURE 1-ENT 211 (Entrepreneurship and Innovation) | EngrYKO" },
  ],
  "Entrepreneurship and intrapreneurship": [
    { youtube_id: "kCtwpisyIe4", title: "Intrapreneurship vs Entrepreneurship — What's the Difference? (IB Business Management) | Nail IB" },
    { youtube_id: "YxqAXTwGrPs", title: "Differences between Entrepreneur and Intrapreneur. | Academic Gain Tutorials" },
  ],
  "Theories of entrepreneurship": [
    { youtube_id: "WCL0Vsc-9uM", title: "LECTURE 2- ENT211: Theories, Rationale and Relevance of Entrepreneurship | EngrYKO" },
  ],
  "Why entrepreneurship matters": [
    { youtube_id: "WCL0Vsc-9uM", title: "LECTURE 2- ENT211: Theories, Rationale and Relevance of Entrepreneurship | EngrYKO" },
    { youtube_id: "u-CXH19u-hE", title: "LECTURE 1-ENT 211 (Entrepreneurship and Innovation) | EngrYKO" },
  ],
  "Characteristics of entrepreneurs": [
    { youtube_id: "bWRl7nkYp8A", title: "LECTURE 3: ENT211: Characteristics of Entrepreneurs | EngrYKO" },
  ],
  "Entrepreneurial thinking": [
    { youtube_id: "QB8J9nCIY9o", title: "LECTURE 4: ENT211: Entrepreneurial Thinking | EngrYKO" },
  ],
  "Innovation and change": [
    { youtube_id: "vZywqaewsPA", title: "LECTURE 8: ENT211: Innovation- Concept and dimensions | EngrYKO" },
  ],
  "Business plans and market analysis": [
    { youtube_id: "WCrEuOwTHN0", title: "Lecture 7 -ENT211: Basics of Feasibility Reports and Business Plans | EngrYKO" },
  ],
  "Ownership and business registration": [
    { youtube_id: "zoJR--708A4", title: "Lecture 5- ENT211: Forms of Business Ownership | EngrYKO" },
    { youtube_id: "bxbTIL_qKsc", title: "LECTURE 6- ENT211: Business Registration, Forming Alliances and Joint Ventures | EngrYKO" },
  ],
  "Partnerships and networking": [
    { youtube_id: "bxbTIL_qKsc", title: "LECTURE 6- ENT211: Business Registration, Forming Alliances and Joint Ventures | EngrYKO" },
  ],
  "Technology and contemporary issues": [
    { youtube_id: "p-GkdVsXUD4", title: "LECTURE 9: ENT211: Contemporary Entrepreneurship Skills | EngrYKO" },
  ],
  "Entrepreneurship in Nigeria": [
    { youtube_id: "gILXy3RViN0", title: "Lecture 10-ENT211: Entrepreneurship in Nigeria | EngrYKO" },
  ],
  "E-commerce foundations": [
    { youtube_id: "rs1H8crTW2c", title: "Lecture 11-ENT211: Basic Principles of e-Commerce | EngrYKO" },
    { youtube_id: "JgOWV-8C4Xs", title: "Types of E-Commerce Explained | The Learning Studio" },
  ],
  "Reduce a language barrier": [
    { youtube_id: "PCNYm5y_E_4", title: "Barriers to Communication: Semantic Barrier | Son of Soil" },
    { youtube_id: "ks4VL0VNekI", title: "The Language Barrier: Thaouyen Emily Pham | TEDx Talks" },
  ],
  "Use feedback to check meaning": [
    { youtube_id: "srY77hwWn_E", title: "What is Feedback in Communication? | Alexander Lyon Communication Coach" },
  ],
  "Identify the actual barrier": [
    { youtube_id: "granKcrDma8", title: "Barriers To Communication (Easiest Explanation) | Social Science Explainer" },
    { youtube_id: "8hnf6x_dNWM", title: "Barriers to Communication | Mahi Silawat" },
  ],
  "Listen attentively": [
    { youtube_id: "PbKfe583xrs", title: "What is Active Listening? (Easy Explanation) | Helpful Professor Explains!" },
    { youtube_id: "Ra6L83XwLko", title: "Active Listening Skills | Alexander Lyon Communication Coach" },
  ],
  "Interpret non-verbal cues in context": [
    { youtube_id: "5CXCG3Rxwqs", title: "Non-Verbal Communication - an introduction to NVC and body language | Kim Tasso" },
    { youtube_id: "mZ_N5dQuijE", title: "Types of Nonverbal Communication- Kinesics, Haptics, Proxemics, Chronemics, Paralinguistic,... | Dr. SALONI NANDAN" },
  ],
  "Recognise expected behaviour": [
    { youtube_id: "bxSolK-vVl4", title: "What are Social Norms? (Folkways, Mores, Taboos) | The Online Sociologist" },
  ],
  "Identify what is valued": [
    { youtube_id: "SEKRnjBQOT8", title: "What are Values & Norms?: Introduction to Sociology | Sociology Vibes" },
    { youtube_id: "BwyUOCarhEU", title: "Culture: Values, Beliefs, and Social Norms | The Sociology Professor" },
  ],
  "Connect ideals with conduct": [
    { youtube_id: "OoBOXOLMmrg", title: "1 Culture Norms and Values | Kant do Philosophy?" },
    { youtube_id: "SEKRnjBQOT8", title: "What are Values & Norms?: Introduction to Sociology | Sociology Vibes" },
  ],
  "Notice informal social control": [
    { youtube_id: "5PVkkKMAJN0", title: "Formal vs Informal Social Control (Easy Explanation) | Helpful Professor Explains!" },
    { youtube_id: "psi7PxpMYUE", title: "What is Social Control?: Introduction to Sociology | Sociology Vibes" },
  ],
  "Understand coordination through norms": [
    { youtube_id: "TSeHya6zIrc", title: "NORMS and SOCIAL CONTROL - Sociology | Prof . M.THANGA DARWIN" },
    { youtube_id: "bxSolK-vVl4", title: "What are Social Norms? (Folkways, Mores, Taboos) | The Online Sociologist" },
  ],
  "Begin with reasoned inquiry": [
    { youtube_id: "lkSmLjWdSHM", title: "Intro to Philosophy & its Main Branches | Donna Quesada Schollhammer" },
    { youtube_id: "_tCl66AbkqI", title: "Philosophy for beginners | Oxford Lifelong Learning, University of Oxford" },
  ],
  "Ask about existence": [
    { youtube_id: "SVSu6efc_Xo", title: "Metaphysics in Philosophy Explained - Introduction to Metaphysics, What is it? | Thinking Deeply with Ben" },
    { youtube_id: "f5BAokhgdZo", title: "Metaphysics - Definition, Examples, Pros, Cons (3 Minute Explainer) | Helpful Professor Explains!" },
  ],
  "Ask what justifies knowledge": [
    { youtube_id: "Dm8dxBscFIE", title: "What is Epistemology? (Philosophical Definitions) | Carneades.org" },
    { youtube_id: "J1Fn_dpiCCM", title: "Intro to Epistemology : The Nature of Knowledge | PhilHelper" },
  ],
  "Examine moral reasons": [
    { youtube_id: "h_sufC5nY18", title: "Moral Reasoning: Ethics Defined | McCombs School of Business" },
    { youtube_id: "zvLRq5e67jQ", title: "Philosophy of Ethics and Morality - Introduction to Ethics (Moral Philosophy) - What is Ethics? | Thinking Deeply with Ben" },
  ],
  "Check whether the conclusion follows": [
    { youtube_id: "y7Sn9d-PBG8", title: "Soundness and validity ⟨03,01⟩ | Logic with Bo" },
    { youtube_id: "R2HxOwGwDE8", title: "Lessons in Logic 4: Validity, Soundness, Strength, Cogency, and Their Opposites | TeacherOfPhilosophy" },
  ],
  "Count using two digits": [
    { youtube_id: "sXxwr66Y79Y", title: "The binary number system | Khan Academy Computing" },
    { youtube_id: "r1b8XAFuwmQ", title: "How To Count in Binary | CHM Tech" },
  ],
  "Apply a Boolean rule": [
    { youtube_id: "YjQSDgCDcYU", title: "Logic Gates, Boolean Logic & Truth Tables Explained | Webronaq" },
  ],
  "Number systems and positional values": [
    { youtube_id: "7FQiRcLjgO0", title: "Number System Conversion: Binary, Octal, Hex | Kwickprep" },
  ],
  "Digital codes: BCD and Excess-3": [
    { youtube_id: "0rLiYpy2CqQ", title: "Binary Coded Decimal (BCD) Code | Neso Academy" },
  ],
  "Logic gates and truth tables": [
    { youtube_id: "YjQSDgCDcYU", title: "Logic Gates, Boolean Logic & Truth Tables Explained | Webronaq" },
  ],
  "Boolean algebra and simplification": [
    { youtube_id: "kh1jlQD252Y", title: "Truth Table to Boolean Expression | Steven Miller" },
  ],
  "Karnaugh maps and combinational adders": [
    { youtube_id: "u2ExFST7K-k", title: "Karnaugh Map Simplification Rules | CSPictorial" },
    { youtube_id: "TWlYPHF1HKM", title: "Full Adder Explained: Truth Table, K-Map & Logic Circuit Design | Smart Learn" },
  ],
  "Integrated-circuit logic families": [
    { youtube_id: "n00XBZ5fpEU", title: "Noise Margin and Fan-out of Logic Gate Explained | ALL ABOUT ELECTRONICS" },
    { youtube_id: "K4ZFa05qEHM", title: "Digital Logic Families Explained | Abhijit Pethe" },
  ],
  "Flip-flops, counters and shift registers": [
    { youtube_id: "S28QFe7EdNI", title: "How Flip-Flops Work - DC to Daylight | element14 presents" },
    { youtube_id: "fyagSrWSWbc", title: "Asynchronous Counters (Ripple Counters) Explained | ALL ABOUT ELECTRONICS" },
    { youtube_id: "bAQfPQqKCHs", title: "Introduction to Registers | ALL ABOUT ELECTRONICS" },
  ],
  "Purpose and architecture of SS7": [
    { youtube_id: "pg47dDUL1T0", title: "SS7 Network Architecture by TELCOMA Global | TELCOMA Global" },
    { youtube_id: "ccy3eUG03yA", title: "SS7 Tutorial | TechLair" },
  ],
  "MTP, SCCP and TCAP": [
    { youtube_id: "BP2gMEkE0wc", title: "Signaling System 7 (SS7): MTP, TCAP, ISUP, SCCP, and Network Elements | Typhon’s Workshop" },
  ],
  "ISUP call setup and release": [
    { youtube_id: "2Me9UXEvWCE", title: "ISDN User Part (ISUP) Protocol Explained - ISUP Call Flows - SS7 - User Parts in SS7 - Signaling | Tech-Talk-with-Naseer Abbas" },
    { youtube_id: "eXCXQ2zFCzQ", title: "ISUP call flow | TechLair" },
  ],
  "Mobile services and intelligent networks": [
    { youtube_id: "6JWcsdD7SZA", title: "Mobile Networks - Location Registers | Info-Prof" },
    { youtube_id: "aBHWJPbYwNQ", title: "Intelligent Network (IN) | TELCOMA Global" },
  ],
  "SS7 security and transport over IP": [
    { youtube_id: "SWkzVX3f3Mc", title: "SS7 Explained: History, Trust Model & Why Telecom Security Still Fails | hacklearn" },
    { youtube_id: "3Zu3EZgJFIo", title: "SIGTRAN: Technical Overview and Main Applications for SS7 over IP | TelcoBridges" },
  ],
  "Store the program in memory": [
    { youtube_id: "0DRMrOorfmE", title: "The Von Neumann architecture | mipalgu" },
  ],
  "Design for the intended workload": [
    { youtube_id: "fyydTNj2QtA", title: "CSE567-13-04A: Types of Workloads for Computer System Performance Evaluation | Raj Jain" },
  ],
  "Balance performance with cost": [
    { youtube_id: "FFJu2LzOiK0", title: "Computer Architecture Performance: Part 1: Metrics, Iron Law, Averages | Gedare Bloom" },
  ],
  "Know the processor's vocabulary": [
    { youtube_id: "DJgZi0Bdp_g", title: "Introduction to Instruction Set Architectures (ISAs) | Matthew Watkins" },
    { youtube_id: "HHMiywo1MSg", title: "What is an Instruction Set Architecture? | David Kopec" },
  ],
  "Hold information for computation": [
    { youtube_id: "0DRMrOorfmE", title: "The Von Neumann architecture | mipalgu" },
    { youtube_id: "LO4ige_j1Ig", title: "Special-Purpose Registers (PC, ACC, MAR and MDR) | MrBrownCS" },
  ],
  "Meaning of limits and indeterminate 0/0": [
    { youtube_id: "hgowL1H3emk", title: "Evaluating Limits by Factoring | The Pi Man" },
    { youtube_id: "ys0Sk0T65T8", title: "Calculus Limits: Factoring to Solve 0/0 Indeterminate Forms | CodeLucky" },
  ],
  "Radical limits by conjugate rationalization": [
    { youtube_id: "hITsBYvgjQs", title: "Evaluating limits by Conjugate Method - Limits and Radicals - Calculus | Calculus" },
    { youtube_id: "6Hf0zIDJby4", title: "How to Solve 0/0 Limits with the Conjugate Trick | Bao Le Math" },
  ],
  "Limits at infinity of rational functions": [
    { youtube_id: "zdojAcdFjOc", title: "Limits at Infinity of Rational Functions | The Organic Chemistry Tutor" },
    { youtube_id: "FeCcuQoufoM", title: "Determine Limits at Infinity of Rational Functions Using Highest Degree Terms | Mathispower4u" },
  ],
  "Logarithm laws and implicit exponential equations": [
    { youtube_id: "q2mNTVo97zg", title: "If x^y=e^(x-y) then prove that dy/dx = log(x) / (1 + log x)^2 | MathOdyssey" },
    { youtube_id: "PpKAZUEl9yk", title: "Calculus - Integration - Show that If x^y = e^(x-y) then dy/dx = (log x)/ (log(xe))^2 | Jatheen Math Channel" },
  ],
  "Quotient rule and full derivative proof": [
    { youtube_id: "qFFU7GClepM", title: "Natural Logarithms and the Quotient Rule | MathTV" },
    { youtube_id: "q2mNTVo97zg", title: "If x^y=e^(x-y) then prove that dy/dx = log(x) / (1 + log x)^2 | MathOdyssey" },
  ],
  "Maclaurin series of ln(1+x)": [
    { youtube_id: "u1GvZjd1JsQ", title: "Taylor series for ln(1+x), Single Variable Calculus | Dr. Bevin Maultsby" },
  ],
  "Measurement and Dimensional Analysis": [
    { youtube_id: "eQHbWwrUvL8", title: "SI Units and Dimensional Analysis – Complete Physics Tutorial | A-Z SCIENCE" },
    { youtube_id: "iXfCIDmulwo", title: "Dimensioning of Physical Quantities | Excellence Academy" },
  ],
  "Vector work and projectile time": [
    { youtube_id: "2hmDGO1VF_8", title: "Work as the Dot Product | Flipping Physics" },
    { youtube_id: "2VCIwysVspQ", title: "Projectile Motion: Time Of Flight | The Why of Psi" },
  ],
  "Equations of Motion in Kinematics": [
    { youtube_id: "75t4HELzQ7I", title: "Kinematics: Constant Acceleration | Physics Almanac" },
    { youtube_id: "iKp49caEL8U", title: "The Fab Five Kinematic Equations | Rory Korzan" },
  ],
  "Dimensions and viscous flow": [
    { youtube_id: "xrXMki9FSSI", title: "Viscosity and Poiseuille's law - Physics | Brief Physics" },
    { youtube_id: "sk9BUMBK6hU", title: "Dimensional Analysis in Detail | Physics Tutoring Hub" },
  ],
  "Dynamics and Motion Under Gravity": [
    { youtube_id: "BVgemK1Y2wA", title: "Free Fall Physics Problems - Acceleration Due To Gravity | The Organic Chemistry Tutor" },
    { youtube_id: "uVHDCJoyQdo", title: "How to use Equations of Motion in 2D - projectiles & kinematics | MathMathsMathematics" },
  ],
  "Dynamics: Collisions, Connected Bodies, and Friction": [
    { youtube_id: "C1XuwHLacao", title: "Inelastic Collision Physics Problems In One Dimension - Conservation of Momentum | The Organic Chemistry Tutor" },
    { youtube_id: "lXSx6A7mc4k", title: "How to Solve a Pulley Problem with Friction | Jesse Mason" },
  ],
  "Neutral means balanced charge": [
    { youtube_id: "SGZnGV2F8gc", title: "8.1Electric Charge and Force | RHSphysicsLee" },
    { youtube_id: "lU8qZ0UyZUk", title: "Electric charge and electric force | Khan Academy" },
  ],
  "Use the inverse-square factor": [
    { youtube_id: "MnJFMPEU49I", title: "Coulomb's law | GetAClass - Physics" },
    { youtube_id: "SoaYSFqXMIg", title: "Coulomb’s Law & Torsion Balance: Why Electrostatic Force Goes as 1/r² | VirtualLab3D" },
  ],
  "Separate force from field strength": [
    { youtube_id: "D2Lh7Dlqn1o", title: "Electric fields (part 1): AP Physics | Khan Academy" },
    { youtube_id: "mBrOrhdEpTg", title: "Electrostatics: Electric Field Strength | Ramta Solutions" },
  ],
  "Calculate capacitance": [
    { youtube_id: "AVlA2G-utgA", title: "How to calculate capacitance of a capacitor? - Physics | Brief Physics" },
    { youtube_id: "TtFtJBZhETc", title: "Capacitors & Capacitance Explained: Charge, Voltage & Geometry | DrOfEng" },
  ],
  "Understand the volt": [
    { youtube_id: "mFEyGiizEbw", title: "Potential Difference - What is voltage? | Science Sauce" },
    { youtube_id: "HmeT-N8TPuY", title: "What is Voltage?: Explained Using BASIC Physics | INTEGRAL PHYSICS" },
  ],
  "Upthrust and apparent weight": [
    { youtube_id: "ZUBYlTczBlU", title: "Archimedes' Principle and Upthrust | lscphysics" },
    { youtube_id: "nBeFlMcSDGw", title: "Archimedes principle : explaining apparent weight loss of objects | suren SIR VIDEOS" },
  ],
  "Divide responsibilities into modules": [
    { youtube_id: "cRtqkKoQNls", title: "Modularity In System Design | Destination Engineer (Formally Destination FAANG)" },
    { youtube_id: "WmOTB2x9k1E", title: "Cohesion and Coupling Explained - High Cohesion and Low Coupling | Learn with Manoj" },
  ],
  "Separate concerns": [
    { youtube_id: "ZfdeN_62TsM", title: "The Separation of Concerns Principle - Software Architecture | The Software Mentor" },
    { youtube_id: "Fv9_udQJTzM", title: "Software Engineering Separation Of Concerns For Beginners | Santamaria Code" },
  ],
  "Software architecture and design": [
    { youtube_id: "k3hKLd7vYZ8", title: "Intro to Software Architecture | Faraday Academy" },
  ],
  "Object-oriented design and reusable patterns": [
    { youtube_id: "aiSAO2AXa9g", title: "Object Oriented Design Patterns Explained | A Dev' Story" },
    { youtube_id: "9hpGdrwRUTQ", title: "Introduction to Design Patterns Overview | Last Minute Lecture" },
  ],
  "SDLC models: how to choose a process": [
    { youtube_id: "glwadLsKjhQ", title: "Software Development Models (Waterfall, Agile Scrum, Agile Kanban) | Our Kaleidoscope Journey" },
  ],
  "Waterfall: sequential development for stable requirements": [
    { youtube_id: "yryJ-6Ck4Xk", title: "Waterfall Model in Software Engineering | Computernetic Zone" },
    { youtube_id: "BtWnTx6hIP0", title: "Waterfall Model Simplified: Phases, Advantages, and Drawbacks | DevOps - Free Tutorials" },
  ],
  "Spiral: risk-driven iterative planning": [
    { youtube_id: "VcanEac3xeg", title: "What is the spiral model in software development? | QA Unlocked" },
  ],
  "Agile: short feedback cycles and changing priorities": [
    { youtube_id: "9zxbDiJohco", title: "Agile Explained in 6 minutes | Connected Cookie" },
    { youtube_id: "Ym22kSGZHdQ", title: "Scrum Explained in 3 Minutes | Coursera" },
  ],
  "Iterative: improve a working version repeatedly": [
    { youtube_id: "pzRhnB27-bc", title: "Incremental Vs Iterative Project Approaches | Techcanvass" },
    { youtube_id: "2KpDK5acf8o", title: "Incremental vs Iterative Models: Which One Fits Your Project? | PM Aspirant" },
  ],
  "Incremental: ship useful modules in slices": [
    { youtube_id: "2KpDK5acf8o", title: "Incremental vs Iterative Models: Which One Fits Your Project? | PM Aspirant" },
    { youtube_id: "pzRhnB27-bc", title: "Incremental Vs Iterative Project Approaches | Techcanvass" },
  ],
  "Prototyping: clarify unclear requirements": [
    { youtube_id: "8xWv9H2d6Oo", title: "Software Testing Tutorial | Fun Doo Testers" },
  ],
  "Compare models and justify project choices": [
    { youtube_id: "glwadLsKjhQ", title: "Software Development Models (Waterfall, Agile Scrum, Agile Kanban) | Our Kaleidoscope Journey" },
  ],
  "Verify against requirements": [
    { youtube_id: "-DrqpERX4Vs", title: "What is Verification and Validation in Software Testing? | Rai Gurukul" },
  ],
  "Document decisions and behaviour": [
    { youtube_id: "Ewz9mTlgTd0", title: "What Is Software Documentation: Types, Importance, & Best Practices | ProProfs" },
  ],
  "Requirements elicitation": [
    { youtube_id: "f178jueVyzY", title: "Fact Finding Techniques | Tech Simplified" },
  ],
  "Requirements specification and management": [
    { youtube_id: "5T9kbviwxcc", title: "What is a Software Requirements Specification (SRS)? With an Example | Modern Requirements" },
    { youtube_id: "39LatZ6TxkQ", title: "Software Engineering: Requirement Specification. What a requirement specification is, why it matters | Charles Ed -- Math Computer Science Programming" },
  ],
  "System models and UML": [
    { youtube_id: "6XrL5jXmTwM", title: "UML class diagrams | Lucid Software" },
    { youtube_id: "4emxjxonNRI", title: "UML use case diagrams: Everything you need to know | Lucid Software" },
  ],
  "Develop systematically": [
    { youtube_id: "i-QyW8D3ei0", title: "Software Development Lifecycle in 9 minutes! | Software Automation" },
  ],
  "Software engineering and software quality": [
    { youtube_id: "TWX2w1pUKQg", title: "Software Quality Attributes Explained for Beginners | Topictrick" },
  ],
  "Software process models": [
    { youtube_id: "glwadLsKjhQ", title: "Software Development Models (Waterfall, Agile Scrum, Agile Kanban) | Our Kaleidoscope Journey" },
  ],
  "Agile, Scrum, XP and Kanban": [
    { youtube_id: "2Q2xe7N-gmU", title: "Agile Frameworks Explained: Scrum, Kanban, XP & Lean | Wise Flame" },
  ],
  "Review: requirements and process choices": [
    { youtube_id: "zCX-N1H8Vps", title: "Functional and Nonfunctional Requirements - Georgia Tech - Software Development Process | Udacity" },
    { youtube_id: "glwadLsKjhQ", title: "Software Development Models (Waterfall, Agile Scrum, Agile Kanban) | Our Kaleidoscope Journey" },
  ],
  "Implementation, reuse, Git and CI": [
    { youtube_id: "eu1KW274sX8", title: "What is Version Control? Explained In 4 Mins! | upGrad Knowledgehut" },
    { youtube_id: "MY9BE6kViow", title: "Continuous Integration and Continuous Deployment in GitHub | Kevin Feasel" },
    { youtube_id: "xzw2QwextY4", title: "Software Reuse | H. Keith Edwards" },
  ],
  "Testing, verification and validation": [
    { youtube_id: "-DrqpERX4Vs", title: "What is Verification and Validation in Software Testing? | Rai Gurukul" },
    { youtube_id: "Nioj1TjaRKk", title: "Levels of Software Testing | TestingDocs" },
  ],
  "Technical debt and project management": [
    { youtube_id: "qGcm6GVyDNw", title: "What is technical debt? Definition, Overview, and Best Practices | ProductPlan" },
    { youtube_id: "fJZQ7gPe-gk", title: "The SDLC, Project Management Methodologies & Frameworks | Austratech" },
  ],
  "Software evolution and maintenance": [
    { youtube_id: "_8aNZZaaoSQ", title: "Types of Software Maintenance (Corrective, Adaptive, Perfective, and Preventive) | Our Kaleidoscope Journey" },
    { youtube_id: "hQrrKITDjQM", title: "Understanding Software Maintenance and Evolution in ISO 12207 | TNV Akademi" },
  ],
};
export function curatedVideosForLesson(title: string): LessonVideo[] {
  return (SOURCES[title.trim()] ?? []).map((v) => ({
    id: "editorial-" + v.youtube_id + "-" + (v.start_seconds ?? 0),
    youtube_id: v.youtube_id,
    title: v.title,
    start_seconds: v.start_seconds ?? 0,
    end_seconds: v.end_seconds ?? null,
  }));
}
