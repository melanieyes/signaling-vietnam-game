# India, Vietnam, Indonesia: stated doctrine vs. behaviour in AI compute, chips and export-control politics (2023 to Dec 2026)

Researcher notes, compiled 2026-12-05. About 18 search and fetch calls were used, so coverage is broad but uneven.

**Source-quality legend:**
- **[P]** primary: government or official.
- **[R]** reputable press or think tank.
- **[S]** secondary, aggregator, blog or SEO site.
- **[BG-unverified]** comes from the researcher's background knowledge and was NOT re-fetched this session. Verify it before quoting.

Signaling classification follows two frameworks:
- **Fearon (1997):** tying hands (audience or commitment costs, paid only if the state backs down) vs sinking costs (paid up front, whatever happens next).
- **Quek (2021):** four mechanisms. Sunk costs, tied hands, installment costs (paid over time, cumulative), and reducible costs (paid up front but recoverable or reversible later).

---

## Q1. INDIA: strategic autonomy / multi-alignment vs compute, chip and export-control behaviour

### Takeaway
India's compute behaviour is overwhelmingly US-stack.
- IndiaAI Mission GPUs come almost entirely from US vendors (Nvidia, AMD, Intel, AWS and Google silicon).
- Its semiconductor buildout is anchored by Micron (US).
- It has no Huawei or Ascend adoption on record.

On top of that technological alignment with the US, India adds rhetorical and diplomatic hedging toward China and Russia:
- the Aug 2025 Tianjin "partners not rivals" meeting;
- ambiguity on Russian oil after the Feb 2026 US interim trade framework.

This fits "multi-alignment" as a doctrine of selective, issue-by-issue alignment. Its hedging is mostly cheap talk or reducible-cost moves, while its US-tech commitments are sunk and installment costs.

### Cited Findings

**(a) Doctrine in official words**
- [BG-unverified] EAM S. Jaishankar's formulations, e.g. *The India Way* (2020), and the "multi-alignment" / "strategic autonomy" language in MEA speeches. Exact wording should be pulled from mea.gov.in. No primary quote was fetched this session.
- Around the Tianjin SCO meeting (31 Aug 2025), Indian readouts stressed strategic autonomy and said ties "should not be viewed through a third-country lens". The Wire and others read the third-country reference as the US. — [The Wire [R]](https://m.thewire.in/article/diplomacy/strategic-autonomy-partners-not-rivals-modi-xi-meet-amid-tariffs-tensions); [Al Jazeera [R]](https://www.aljazeera.com/news/2025/8/31/india-committed-to-improving-ties-with-china-modi-tells-xi-before-sco-meet)
- Modi and Xi agreed India and China are "development partners, not rivals" (Tianjin, 31 Aug 2025). — [Chinese gov portal [P, PRC]](https://english.www.gov.cn/news/202508/31/content_WS68b41497c6d0868f4e8f533c.html); [ThePrint [R]](https://theprint.in/diplomacy/development-partners-not-rivals-say-modi-xi-at-meet-pm-underlines-peace-at-borders-key-to-growth-of-ties/2732795)

**(b) Compute and chip actions, dated**

*IndiaAI Mission compute: counts and vendors*
- The mission was approved Mar 2024 [BG-unverified: Rs 10,371.92 crore outlay; original target about 10,000 GPUs].
- The official target was 10,000 GPUs. By about Dec 2025 capacity was "more than 38,000 GPUs", about 3.8x the target. — [IMPRI [S]](https://www.impriindia.com/insights/policy-update/developing-indiaais-dream/); [Digital India / MeitY release [P]](https://www.digitalindia.gov.in/press_release/indiaai-mission-expands-ai-ecosystem-with-affordable-compute-and-startup-support/)
- Sep 2025: MeitY Secretary S. Krishnan said India had secured 38,000 GPUs under a voucher/subsidy model. — [YourStory [S/R]](https://yourstory.com/2025/09/india-ai-38000-gpus-voucher-model)
- An earlier PSA snapshot said "crosses 34,000 GPUs". — [PSA PDF [P]](https://psa.gov.in/CMS/web/sites/default/files/publication/India%E2%80%99s%20Common%20Compute%20Capacity%20Crosses%2034%2C000%20GPUs.pdf)
- **Conflict:** sources use 34k vs 38k vs about 40k (AIM), and "empanelled / onboarded / deployed" are used loosely. Empanelled capacity is not the same as installed, government-owned GPUs.
- Vendors:
  - Empanelled providers offer Nvidia H100, H200, L40S and A100, AMD MI300X and MI325X, and Intel Gaudi 2 and 3.
  - Later tender rounds added AWS Trainium and Inferentia and Google Trillium TPUs.
  - Fourth-round bids include Yotta (17,000 Nvidia B300) and Cyfuture (1,024 B200). These are bids, not deployments.
  - No Chinese accelerators (Huawei Ascend etc.) appear in any listing found.
  - Sources: [Analytics India Magazine [R/S]](https://analyticsindiamag.com/ai-features/indiaais-40000-gpus-are-still-short-to-train-big-ai-models); [Nvidia blog [P-corporate]](https://blogs.nvidia.com/blog/india-ai-mission-infrastructure-models/)
- Feb 2026, India AI Impact Summit (New Delhi), day two: Minister Ashwini Vaishnaw announced 20,000 more GPUs "in the coming weeks" on top of the existing 38,000. — [Digital India release [P]](https://www.digitalindia.gov.in/press_release/india-to-add-20000-gpus-beyond-existing-38000-to-strengthen-national-ai-infrastructure-announces-meity-minister-shri-ashwini-vaishnaw-at-day-two-of-india-ai-impact-summit-2026/)
- A 200,000-GPU aspiration is also reported. — [Angel One [S]](https://www.angelone.in/news/economy/india-targets-200000-gpu-infrastructure-to-accelerate-ai-mission)
- Jun/Jul 2026: Business Standard reports a "capability gap" despite subsidised GPUs. — [Business Standard [R]](https://business-standard.com/technology/artificial-intelligence/india-ai-compute-race-subsidised-gpu-capability-gap-126062900734_1.html)

*AI Diffusion Rule: Tier 2 status and reaction*
- Jan 2025: under the Biden AI Diffusion Framework, India was placed in Tier 2 ("controlled access"), capping its access to US compute. — [Takshashila [R]](https://takshashila.org.in/content/blogs/20250704-ai-diffusion-framework-repeal.html); [Carnegie India [R]](https://carnegieendowment.org/india/research/2025/05/ai-diffusion-rule-repeal-trump)
- May 2025: the Trump administration rescinded the rule before it took effect. Indian think-tank commentary welcomed this as good for strategic autonomy, with limited immediate effect. — [Outlook Business [R]](https://www.outlookbusiness.com/deeptech/artificial-intelligence/trump-rolls-back-biden-era-ai-diffusion-rule-what-it-means-for-india-china); [Vision IAS digest of ET [S]](https://visionias.in/current-affairs/upsc-daily-news-summary/article/2025-05-30/the-economic-times/international-relations/get-ai-ready-before-more-trust)
- 16 Nov 2026: a BIS interim final rule formally rescinded the AI Diffusion Rule and added five countries to licence requirements. India was **not** among them; the five are Indonesia, Malaysia, Singapore, Thailand and Brazil. — [Akin Gump [R]](https://www.akingump.com/en/insights/alerts/bis-issues-interim-final-rule-restricting-remote-access-to-advanced-semiconductors-adding-five-countries-to-advanced-computing-license-requirements-and-formally-rescinding-ai-diffusion-rule)
- Gap: no official MEA or MeitY public statement on Tier 2 placement was found. Reaction came mainly through think tanks and industry.

*iCET to TRUST*
- Feb 2025: iCET was rebranded and relaunched as the US-India TRUST initiative (Transforming the Relationship Utilizing Strategic Technology). Its central pillar is a joint roadmap to accelerate AI infrastructure. — [Carnegie India [R]](https://carnegieendowment.org/india/posts/2025/04/the-india-us-trust-initiative-the-us-india-roadmap-on-accelerating-ai-infrastructure-a-policy-agenda)
- [BG-unverified] iCET was launched Jan 2023 (NSA Doval and NSA Sullivan); the TRUST relaunch came at the Modi-Trump meeting of 13 Feb 2025.

*India Semiconductor Mission*
- Micron Sanand (Gujarat) ATMP/OSAT: an assembly and test plant, not a wafer fab, worth about US$2.75 bn including government support.
  - Construction began 2023 [BG-unverified: approved June 2023].
  - Production began 2025-26. Modi inaugurated the facility in early 2026.
  - Micron expects "tens of millions" of chips in 2026, scaling to "hundreds of millions" in 2027.
  - Sources: [Inc42 [R]](https://inc42.com/buzz/micron-begins-semiconductor-production-from-2-75-bn-sanand-plant/); [Entrepreneur India [S/R]](https://india.entrepreneur.com/business-news/micron-to-scale-sanand-chip-output-to-hundreds-of-millions); [Computer Weekly [R]](https://www.computerweekly.com/news/366639653/Micron-opens-275bn-chip-assembly-plant-in-India)
  - **Date conflict:** Mint (May 2024) predicted first chips in H1 2025, and Gujarat Samachar said late 2025. Actual output arrived later, around 2026. — [Mint via PressReader [R]](https://www.pressreader.com/india/mint-mumbai/20240503/281968907764210); [Gujarat Samachar [S]](https://english.gujaratsamachar.com/news/gujarat/microns-sanand-chip-plant-nears-completion-production-set-for-late-2025)
- Tata-PSMC Dholera fab (28 nm and above): still under construction, with output expected 2027-28. That date comes from a weak blog source and should be treated cautiously. — [abhs.in [S, low quality]](https://abhs.in/blog/micron-sanand-india-first-semiconductor-factory-2026)
  - 10 projects have been approved under Semicon India (Dholera, Noida, Assam, Odisha, Punjab). — [Entrepreneur India [S/R]](https://india.entrepreneur.com/?p=94244)
  - [BG-unverified] Approved Feb 2024; about Rs 91,000 crore.

*Leakage risk*
- Sep 2026: C4ADS ("Covert Compute") identified 50 shipments of restricted Nvidia GPUs diverted via networks involving Vietnam, India and Malaysia to Hong Kong and China (2023-25), worth about US$13.4 m. This is small in value but names India. — [Vietcetera summarising C4ADS [S/R]](https://vietcetera.com/en/the-jensen-huang-fallout-how-nvidias-megaspeed-headache-reaches-vietnams-ai-boom)

*Russian-oil tariff penalty and the Feb 2026 interim deal*
- [BG-unverified] Aug 2025: the US imposed an extra 25% "Russian oil" penalty tariff on India, bringing the total to 50%.
- Early Feb 2026: in the US-India interim trade framework, the 25% Russian-oil penalty was removed and the reciprocal rate set at 18%. The White House said India "committed to stop directly or indirectly importing" Russian oil, but the joint statement itself reportedly did not mention Russian oil. — [Business Today [R]](https://www.businesstoday.in/india/story/india-reiterates-energy-security-priority-amid-us-tariff-rollback-on-russian-oil-trade-515118-2026-02-07); [The Wire [R]](https://m.thewire.in/article/diplomacy/mea-russian-oil-venezuelan-purchase-trump-india-us-trade-deal)
- **Did India publicly confirm it would stop Russian oil? No.**
  - 5-7 Feb 2026: MEA said energy security of 1.4 bn Indians is the "supreme priority".
  - Foreign Secretary Vikram Misri said "national interest" guides energy decisions ("You will continue to see…").
  - 12 Feb 2026: spokesperson Randhir Jaiswal said only that the joint statement "is the framework and remains the basis of our mutual understanding".
  - Press characterisations differ: some say MEA "denied" the claim, others that it "avoided" it.
  - Sources: [Siasat [S]](https://www.siasat.com/mea-avoids-direct-answer-on-us-claim-linking-russian-oil-to-trade-deal-3348064/amp/); [Outlook "MEA ambiguous" [R]](https://www.outlookindia.com/amp/story/national/mea-ambiguous-on-trumps-russian-oil-claim); [india.com quoting Misri [S]](https://www.india.com/news/india/foreign-secretary-vikram-misri-india-issues-big-clarification-on-oil-imports-from-russia-after-donald-trumps-claim-8299960/); [The Statesman [R]](https://www.thestatesman.com/india/will-india-stop-buying-russian-oil-here-is-what-piyush-goyal-and-mea-said-1503553462.html)
- What refiners actually did: Reuters reported Indian refiners avoiding Russian oil for April delivery, and Russian intake fell to a two-year low in Dec 2025. Behaviour shifted toward the US ask while official rhetoric stayed ambiguous. — [Reuters via Yahoo [R]](https://www.yahoo.com/news/articles/indian-refiners-avoid-russian-oil-045706762.html)

*China thaw, 2025*
- Aug 2025: during Wang Yi's visit to India, China reportedly agreed to lift curbs on rare earths, fertilisers and tunnel-boring machines. These are Indian media reports, and no official PRC confirmation was found. — [Dawn/Reuters [R]](https://www.dawn.com/news/1938620/india-committed-to-improving-ties-with-china-modi-tells-xi)
- 31 Aug to 1 Sep 2025: Modi attended the SCO summit in Tianjin, his first trip to China in about 7 years. — [Irish Times [R]](https://www.irishtimes.com/world/asia-pacific/2025/08/31/chinas-xi-and-indias-modi-move-to-repair-ties)

### Inferences

*(c) Match with doctrine*
- India's compute and chip behaviour aligns with the US in substance:
  - US-vendor GPUs;
  - Micron as the flagship;
  - TRUST;
  - not being placed on BIS's Nov 2026 high-risk list (that was a US decision, not India's, but it shows US trust in India).
- The China and Russia elements are diplomatic and commodity-level, not tech-stack. Multi-alignment works here as "align on tech with the US, hedge on diplomacy and energy". The doctrine's equidistance language overstates actual tech equidistance.

*(d) Signaling classification*
- **IndiaAI GPU procurement and subsidies** (2024-26, recurring tender rounds): **installment costs** (Quek). These are repeated, cumulative fiscal outlays on a US stack. Signal TO the US, and to US firms, that India is a reliable compute market. Lock-in builds up over time.
- **Semiconductor Mission subsidies for Micron and Tata-PSMC:** **sunk costs** (Fearon/Quek). Large up-front fiscal subsidies (about 50% central plus state support) are irrecoverable. Mainly a signal TO the US and its partners (Taiwan's PSMC) of supply-chain alignment.
- **TRUST relaunch (Feb 2025):** a leader-level public commitment, so mild **tied hands**. Its audience costs are low because it is a framework without binding obligations.
- **Tianjin "partners not rivals" (Aug 2025):** largely **cheap talk / reducible costs**. Diplomatic warming can be reversed at little cost. Signal TO China (de-escalation) and simultaneously TO the US (leverage during the tariff fight). This is deliberate ambiguity.
- **Russian oil after Feb 2026:** behaviour (refiners cut purchases) is a quiet costly action TO the US, while official rhetoric refuses a tied-hands pledge, keeping deniability TO Russia and domestic audiences. Classic **avoidance of tied hands**: India pays some real cost (pricier crude) but declines the audience-cost commitment. Closest Quek analogue is **reducible costs**: purchases can resume.

### Gaps
- No primary MEA text of Jaishankar's multi-alignment definition was fetched.
- No official Indian government reaction to Tier 2 placement (Jan 2025) was found.
- The AI Impact Summit (Feb 2026) declaration: who signed it, whether China and the US both did, and its text were not found.
- India's stance on US "Pax Silica"-type initiatives was not found.
- Exact IndiaAI GPU split by vendor (Nvidia vs AMD share) is not published in what was found.
- Tata-PSMC Dholera status rests on weak sourcing.

---

## Q2. VIETNAM: bamboo diplomacy, the "Four Nos", dual comprehensive strategic partnerships vs compute, chip and export-control behaviour

### Takeaway
Vietnam's behaviour is the clearest case of "bending with the wind".

It took on visible US-stack compute commitments:
- FPT's $200 m Nvidia AI factory (Apr 2024);
- the Nvidia-government agreement (Dec 2024);
- Viettel's DGX B200 (2025-26);
- semiconductor strategy Decision 1018 (Sep 2024).

It also signed a US trade framework with transshipment language (Jul and Oct 2025).

Yet after the April 2025 Xi visit and the US tariff shock it quietly let Huawei and ZTE into 5G (2025-26), reversing its 2020 "Clean Network" exclusion. Its AI law (in force 1 Mar 2026) is EU-modelled, not aligned with either pole. This matches bamboo diplomacy's balancing well. Vietnam's signals are mostly targeted, low-visibility moves to each side.

### Cited Findings

**(a) Doctrine**
- [BG-unverified] "Four Nos", from the 2019 Defence White Paper: no military alliances; no siding with one country against another; no foreign military bases or use of Vietnamese territory against other countries; no use of force or threat of force in international relations.
- [BG-unverified] "Bamboo diplomacy" (ngoại giao cây tre): Nguyen Phu Trong's 2016 and 2021 formulation, "firm roots, strong trunk, flexible branches".
- [BG-unverified] The US-Vietnam Comprehensive Strategic Partnership was announced 10-11 Sep 2023 during Biden's Hanoi visit. The China-Vietnam "community with a shared future of strategic significance" was agreed during Xi's Dec 2023 visit, on top of the 2008 China CSP.
- 14-15 Apr 2025: Xi visited Hanoi. Reuters reported "dozens" of cooperation agreements covering supply chains, AI, joint maritime patrols and railways. — [Reuters via Fidelity [R]](https://fidelity.com/news/article/default/202504140227RTRSNEWSCOMBINED_L1N3QS01C_1); [Joint statement, Viet Nam News [P-adjacent state media]](https://vietnamnews.vn/politics-laws/1715907/viet-nam-china-issue-joint-statement-following-chinese-leader-xi-jinping-s-visit.html)
- The railway and road package within it comprised 7 documents: 2 intergovernmental treaties, 2 ODA agreements and 3 ministerial accords, 4 of them railway-related. A bilateral railway cooperation committee was created. — [Vietnam Ministry of Construction [P]](https://moc.gov.vn/en/news/84677/vietnam-and-china-sign-7-important-documents-on-railways-and-roads.aspx); [Gov portal baochinhphu [P]](https://en.baochinhphu.vn/viet-nam-china-sign-cooperation-documents-on-railway-and-road-transport-111250415112846027.htm)
- The commonly cited "45 documents" total was not confirmed in this session.
- Apr 2026: China offered loans and technology for Vietnam's railways. — [Reuters via Internazionale [R]](https://www.internazionale.it/ultime-notizie-reuters/2026/04/17/china-offers-loans-technology-for-vietnam-railways)

**(b) Compute and chip actions, dated**
- 23 Apr 2024: FPT announced a US$200 m "AI Factory" with Nvidia H100 GPUs and Nvidia's software stack. It began offering compute services in 2025 with "thousands" of Nvidia chips. — [VnExpress [R]](https://e.vnexpress.net/news/business/companies/fpt-and-nvidia-to-build-200m-ai-factory-in-vietnam-4737788.html); [The Star/Reuters [R]](https://www.thestar.com.my/tech/tech-news/2024/04/23/vietnam039s-fpt-to-invest-200-million-in-ai-factory-using-nvidia-chips)
- Sep 2024: PM Decision 1018/QĐ-TTg set a semiconductor strategy to make Vietnam a "trusted link" in global chip supply chains to 2030, with vision to 2050. — [Vietcetera [S/R]](https://vietcetera.com/en/the-jensen-huang-fallout-how-nvidias-megaspeed-headache-reaches-vietnams-ai-boom)
  - [BG-unverified] Targets of 50,000 engineers and an initial small fab by 2030. The decision was dated 21 Sep 2024.
- 5 Dec 2024: Nvidia signed an agreement with the Vietnamese government to set up an AI R&D centre and AI data centre. The deal includes expanding military-owned Viettel's AI data centre. — [The Star/Reuters [R]](https://www.thestar.com.my/tech/tech-news/2024/12/05/nvidia-signs-ai-cooperation-agreement-with-vietnamese-government); [RFA [R]](https://rfa.org/english/vietnam/2024/12/09/vietnam-nvidia-chip-ai/); [The Diplomat [R]](https://sv7.thediplomat.com/2024/12/vietnam-signs-agreement-with-nvidia-to-establish-ai-research-and-data-centers)
  - [BG-unverified] Nvidia also acquired VinBrain (Vingroup) at the time.
- Viettel launched Vietnam's first Nvidia DGX B200 system at Hoa Lac. VOV reports it as launched, and Vietcetera dates formal deployment to Feb 2026, a minor date ambiguity. — [VOV [P-state media]](https://english.vov.vn/en/society/viettel-launches-vietnams-first-nvidia-dgx-b200-supercomputer-for-ai-development-post1267372.vov)
- Under the Jan 2025 AI Diffusion framework, Vietnam was in Tier 2 [BG-unverified for Vietnam specifically]. Vietnam was not among the five countries added to licence requirements on 16 Nov 2026. — [w.media [R]](https://w.media/?p=45404)
- No source was found confirming specific BIS licences for Viettel or FPT orders, which is notable given Viettel is owned by the Ministry of Defence.
- Sep 2026: the C4ADS "Covert Compute" report names Vietnam among the diversion routes for 50 restricted Nvidia GPU shipments, 2023-25. — [Vietcetera [S/R]](https://vietcetera.com/en/the-jensen-huang-fallout-how-nvidias-megaspeed-headache-reaches-vietnams-ai-boom)
- May 2025: BIS guidance on diversion red flags (opaque ownership etc.). — same source.

*AI law*
- Law on Artificial Intelligence No. 134/2025/QH15 was passed 10 Dec 2025, with 429 of 434 votes, and took effect 1 Mar 2026. It has 35 articles.
  - It uses a three-tier risk classification, heavily borrowing from the EU AI Act.
  - Foreign providers of high-risk AI must keep a legal point of contact in Vietnam.
  - It creates a national AI database and portal and a sandbox.
  - Grace periods run to 1 Mar 2027, or 1 Sep 2027 for health, education and finance. RMIT instead cites an 18-month period, a minor conflict.
  - Sources: [Gov portal [P]](https://en.baochinhphu.vn/first-ever-law-on-artificial-intelligence-approved-111251211093619398.htm); [VnEconomy [R]](https://en.vneconomy.vn/national-assembly-approves-vietnams-first-ai-law.htm); [Baker McKenzie [R]](https://www.bakermckenzie.com/en/insight/publications/2026/02/vietnam-artificial-intelligence-law-foundation-and-outlook); [Allen & Gledhill [R]](https://www.allenandgledhill.com/perspectives/publications/bulletins-vietnam/2026/vietnam-s-new-law-on-artificial-intelligence-risk-based-regulatory-framework-in-force-1-march-2026/); [Rajah & Tann [R]](https://www.rajahtannasia.com/viewpoints/new-law-on-artificial-intelligence-takes-effect-on-1-march-2026/)

*US trade deal and transshipment*
- 2 Jul 2025: Trump announced 20% tariffs on Vietnamese goods and 40% on goods "transshipped" through Vietnam. Hanoi did not confirm the rates at the time. — [Al Jazeera [R]](https://www.aljazeera.com/economy/2025/7/2/trump-announces-deal-to-impose-20-tariff-on-trade-with-vietnam); [Fortune [R]](https://fortune.com/asia/2025/07/03/trump-vietnam-trade-deal-transshipment-tariffs); [NPR [R]](https://www.npr.org/2025/07/02/nx-s1-5422252/trump-trade-deal-vietnam-tariff)
- 26 Oct 2025, at the ASEAN Summit in Kuala Lumpur: the joint statement on the US-Viet Nam Framework kept the 20% reciprocal rate and set possible zero tariffs for listed products (Annex III to EO 14346). Analysts called the transshipment language "softer" than in the Malaysia and Cambodia deals. — [White House [P]](https://www.whitehouse.gov/briefings-statements/2025/10/joint-statement-on-united-states-vietnam-framework-for-an-agreement-on-reciprocal-fair-and-balanced-trade); [USTR fact sheet [P]](https://ustr.gov/about/policy-offices/press-office/fact-sheets/2025/october/fact-sheet-united-states-and-viet-nam-reach-framework-agreement-reciprocal-fair-and-balanced-trade); [Vietnam gov portal [P]](https://en.baochinhphu.vn/viet-nam-us-announce-joint-statement-for-reciprocal-fair-and-balanced-trade-agreement-111251026194941083.htm); [Vietnam Briefing [S/R]](https://www.vietnam-briefing.com/news/us-vietnam-framework-for-trade-agreement-key-terms-and-expectations.html/)
- Gap: whether a final signed agreement exists as of Dec 2026 was not confirmed.

*Huawei and Chinese stack*
- 2019-20: Viettel picked Ericsson (Hanoi) and Nokia (HCMC) for 5G. In 2020 Vietnam joined the US "Clean Network" initiative, committing not to use Huawei or ZTE 5G equipment. — [Mobile World Live [R]](https://www.mobileworldlive.com/ericsson/viettel-leaves-huawei-off-5g-supplier-list/); [Fulcrum/ISEAS [R]](https://fulcrum.sg/article/commentaries/why-does-vietnam-shy-away-from-huaweis-5g-technologies-by-le-hong-hiep/)
- 2025 reversal, after the US tariffs:
  - Apr 2025: a Huawei-including consortium won a US$23 m 5G equipment contract.
  - Jun 2025: Huawei signed a 5G technology-transfer agreement with Viettel.
  - Viettel and VNPT signed 5G supply contracts with ZTE and Huawei in 2025.
  - Sources: [Reuters exclusive via AOL [R]](https://www.aol.com/articles/exclusive-huawei-zte-seal-5g-003622988.html); [Reuters 6 Mar 2026 via The Star [R]](https://www.thestar.com.my/aseanplus/aseanplus-news/2026/03/06/vietnam-eyes-new-5g-deals-with-chinese-tech-firms-sources-say-despite-us-warnings)
- 6 Mar 2026: Reuters reported that Mobifone, police-owned since 2025, planned a 5G base-station tender possibly with quotas for Chinese firms, excluding big cities.
  - A Huawei base station is already on a Mobifone tower in central HCMC near the US Consulate.
  - Feb 2026: US officials warned To Lam's Washington delegation that reliance on "non-trusted" vendors could jeopardise US investment. One source; anonymous sourcing throughout.
  - Feb 2026: Hanoi approved Starlink as a preferential pilot, a counter-move toward the US.
  - Source: [Reuters via The Star [R]](https://www.thestar.com.my/aseanplus/aseanplus-news/2026/03/06/vietnam-eyes-new-5g-deals-with-chinese-tech-firms-sources-say-despite-us-warnings)
- No evidence was found of Huawei or Chinese hardware in Vietnamese AI data centres. All known AI compute is Nvidia.

### Inferences

*(c) Match with doctrine*
- Behaviour matches bamboo diplomacy closely, through functional segmentation:
  - AI compute goes to the US stack (Nvidia via FPT and Viettel).
  - Telecoms and 5G are partly reopened to China.
  - Railway infrastructure goes to Chinese loans and technology.
  - AI regulation follows a third model (the EU).
- The "Four Nos" is military-only and not directly tested by chip policy. Even so, letting MoD-owned Viettel host Nvidia's flagship systems while also taking Huawei 5G technology transfer is precisely "not siding with one against the other".

*(d) Signaling classification*
- **Decision 1018 and Nvidia government MoU (2024):** strategic planning documents. Mild **tied hands** (public targets) plus **installment costs** (workforce and fab spending over years). Signal TO the US: "trusted link".
- **FPT $200 m AI factory:** a private **sunk cost**, with the signal mainly TO Nvidia and US markets.
- **Jul and Oct 2025 trade framework with transshipment clauses:** **tied hands** TO the US. The transshipment commitment creates audience and enforcement costs if Vietnam is caught rerouting Chinese goods. The softer wording (vs Malaysia and Cambodia) lowers those costs, which is deliberate.
- **Huawei and ZTE 5G contracts (2025-26):** low-visibility, reported only via leaks and tenders, with quotas and exclusion of big cities. A **reducible-cost**, deliberately ambiguous signal TO China. Contracts are small (US$23 m) and geographically fenced, so reversible. They are not publicised, which avoids tying hands toward China or provoking the US.
- **Starlink pilot (Feb 2026):** a reducible-cost offsetting signal TO the US, also reversible (it is a pilot).
- **April 2025 Xi agreements, including an AI cooperation line:** mostly MoUs, so cheap talk, except railway ODA loans, which are **installment costs** creating long-run dependence on China.

### Gaps
- Official texts of the "Four Nos" and the bamboo-diplomacy speeches were not fetched.
- The exact Xi-visit document count (45?) was not confirmed.
- BIS licence status for Viettel's B200s was not found.
- Whether the final US-Vietnam reciprocal agreement was signed was not confirmed.
- Any Vietnamese government statement on the C4ADS findings or Megaspeed was not found.
- No data on Chinese cloud providers (Alibaba, Huawei Cloud) in Vietnam was found this session.

---

## Q3. INDONESIA: bebas aktif and BRICS membership vs compute, chip and export-control behaviour

### Takeaway
Indonesia is the most openly two-sided.
- It joined BRICS (6 Jan 2025), framed explicitly as bebas aktif.
- It courts Chinese clouds: Huawei Cloud's 4th Jakarta availability zone, Tencent's US$500 m, Alibaba, and a pitch of the data-centre sector to Chinese firms.
- At the same time it courts Nvidia-stack megaprojects in Batam (a 360 MW AI factory, up to 170k GPUs planned for 2027-28).

This openness has now drawn the most severe US response of the three countries:
- 16 Nov 2026: a BIS interim final rule put Indonesia on a licence requirement, with remote-access curbs on China-linked users.
- An FBI-requested police probe into Megaspeed for alleged Nvidia diversion via Indonesia.
- Reported Nvidia holds on server shipments.

In short, the doctrine is being tested and the US has started to price the ambiguity.

### Cited Findings

**(a) Doctrine**
- 6 Jan 2025: Brazil, as 2025 BRICS chair, announced Indonesia's full membership, approved by consensus. — [Al Jazeera [R]](https://www.aljazeera.com/news/2025/1/7/indonesia-joins-brics-group-of-emerging-economies); [Jakarta Post [R]](https://www.thejakartapost.com/world/2025/01/07/indonesia-joins-brics-bloc-as-full-member)
- 7 Jan 2025, Kemlu: "Pemerintah Republik Indonesia menyambut baik pengumuman dari Brasil sebagai Ketua BRICS 2025, mengenai bergabungnya Indonesia sebagai anggota penuh di BRICS". The statement tied membership to the constitutional mandate to play an active role in world order. — [CNBC Indonesia [R]](https://www.cnbcindonesia.com/news/20250107130827-4-601327/sah-ri-resmi-masuk-brics-ini-kata-kemlu); [Katadata [R]](https://katadata.co.id/amp/finansial/makro/677ce8abd9418/indonesia-jadi-anggota-brics-kemlu-apresiasi-dukungan-rusia-dan-brasil/)
- 10 Jan 2025: FM Sugiono rejected claims BRICS membership departs from bebas aktif, calling it "wujud politik bebas aktif" (an embodiment of free and active policy). He cited parallel memberships (G20, APEC, IPEF, MIKTA) and the CPTPP bid, and said Indonesia would be a "bridge-builder". — [Bisnis.com [R]](https://kabar24.bisnis.com/read/20250110/15/1830521/menlu-sugiono-keanggotaan-ri-di-brics-wujud-politik-bebas-aktif); [detik [R]](https://news.detik.com/berita/d-7726404/menlu-sugiono-tepis-anggapan-ri-gabung-brics-melenceng-dari-bebas-aktif); [Anadolu [R]](https://aa.com.tr/en/asia-pacific/indonesia-defends-joining-brics-vows-to-be-bridge-builder-amid-shifting-alliances/3447322)
- A DPR research brief (Jan 2025) interprets "bebas" as freedom from external interference in deciding foreign policy. — [DPR P3DI [P]](https://berkas.dpr.go.id/pusaka/files/info_singkat/Info%20Singkat-XVII-1-I-P3DI-Januari-2025-183.pdf)
- [BG-unverified] Hatta's 1948 "Mendayung di antara dua karang" (rowing between two reefs) is the origin text of bebas aktif.

**(b) Compute and chip actions, dated**

*Chinese digital infrastructure*
- Huawei Cloud runs 3 availability zones in Jakarta (about 91% utilised) and plans a 4th in 2026. — [Jakarta Post, 3 Dec 2025 [R]](https://www.thejakartapost.com/business/2025/12/03/huawei-cloud-to-expand-data-centers-in-indonesia-next-year)
- Tencent: a US$500 m commitment through 2030, with its 3rd Indonesian data centre operational Jun 2025. Alibaba runs 3 data centres and has a 5-year cloud deal with GoTo. — [DCD [R]](https://www.datacenterdynamics.com/en/news/tencent-to-invest-500m-for-data-center-development-in-indonesia); [Data Center Knowledge [R]](https://www.datacenterknowledge.com/asia-pacific/cloud-platforms-fuel-data-center-construction-boom-indonesia)
- The investment ministry pitched the data-centre sector to Chinese firms at an Indonesia-China forum. It projects a US$1.83 bn market in 2026 (up from US$1.44 bn in 2025) and reports US$38.34 bn of realised Chinese investment, all sectors, 2021 to H1 2026. — [Antara [P-state news agency]](https://en.antaranews.com/news/423768/indonesia-pitches-us18-billion-data-center-sector-to-chinese-firms)

*US and Nvidia stack*
- [BG-unverified] Apr 2024: Indosat and Nvidia announced a US$200 m AI centre in Surakarta (Solo). Seen only as a sidebar link in [Indonesia Business Post [S]](https://indonesiabusinesspost.com/7937/markets-and-finance/nvidia-halts-ai-server-shipments-to-indonesia-and-three-other-southeast-asian-markets).
- Batam: Firmus (Australia) and DayOne (Singapore, Chinese-founder origins [BG-unverified]) plan a 360 MW Nvidia "AI Factory" campus, with up to 170,000 GPUs in 2027-28. — [Katadata [R]](https://katadata.co.id/digital/teknologi/6b092c90b4ffd/nvidia-setop-pengiriman-server-ai-bagaimana-nasib-ai-factory-360-mw-di-batam)
- 12 Jul 2026: the government was seeking Nvidia investment to increase data-centre capacity. A reported potential US$4.5 bn Nvidia Batam investment is **unconfirmed**. — [Jakarta Post [R]](https://thejakartapost.com/business/2026/07/12/govt-eyes-nvidia-investment-to-increase-data-center-capacity)
- 2025-26: the WSJ reported about 2,300 Nvidia Blackwell GPUs (32 GB200 racks) at an Indonesian telecom provider rented by a Chinese AI firm, a "cloud loophole". — [Tom's Hardware [S/R summarising WSJ]](https://www.tomshardware.com/tech-industry/artificial-intelligence/chinese-ai-startup-gets-access-to-2-300-banned-blackwell-gpus-by-exploiting-cloud-loophole-rents-compute-from-indonesian-firm-with-32-nvidia-gb200-server-racks); [PC Gamer [S]](https://www.pcgamer.com/software/ai/a-wall-street-journal-investigation-claims-to-have-tracked-how-2-300-nvidia-blackwell-ai-chips-made-their-way-to-china-via-an-indonesian-telecoms-provider)
  - [BG-unverified] The telecom provider was Indosat and the user INF Tech.
- 1 Jun 2026: the US moved to halt Nvidia AI chip shipments to Chinese-headquartered firms outside China. — [Jakarta Post [R]](https://www.thejakartapost.com/business/2026/06/01/us-to-halt-nvidia-ai-chip-shipments-to-chinese-firms-outside-china)

*FBI-linked chip probe*
- Indonesian police confirmed an FBI request to investigate Megaspeed, a Singapore-based firm at the centre of a US probe, over suspected illegal Nvidia exports.
  - An official alleged most Megaspeed-purchased Nvidia hardware was shipped to Indonesia and then to China, "possibly by private jet".
  - Raid reports **conflict**: one police chief denied a search, while The Star/ANN (16 Nov 2026) reported a raid that found empty or unused server racks.
  - Sources: [Indonesia Business Post [S/R]](https://indonesiabusinesspost.com/7853/financial-crimes/fbi-linked-nvidia-chip-probe-puts-indonesia-under-us-export-control-scrutiny); [The Star/ANN [R]](https://www.thestar.com.my/aseanplus/aseanplus-news/2026/11/16/indonesian-police-find-empty-server-racks-during-raid-on-megaspeed-subsidiary); [Anadolu [R]](https://anews.com.tr/world/2026/11/17/indonesia-raided-megaspeed-subsidiary-before-nvidia-fiasco-report)
  - [BG-unverified] Bloomberg first reported on Megaspeed in Dec 2025, per a Vietcetera reference.

*Export licence requirement*
- 16 Nov 2026: a BIS interim final rule requires a licence to export, re-export or transfer advanced US AI chips to Indonesia, Malaysia, Singapore, Thailand and Brazil.
  - It requires due diligence on ownership by China or Macau persons.
  - It restricts remote access by China-linked users.
  - US-headquartered firms can qualify for an exclusion with reporting duties.
  - Cloud providers have 90 days to obtain licences.
  - The effective date is reported as 19 Nov 2026 by a weak source. Trump was visiting Asia at the time, per Bloomberg.
  - Sources: [Akin Gump [R]](https://www.akingump.com/en/insights/alerts/bis-issues-interim-final-rule-restricting-remote-access-to-advanced-semiconductors-adding-five-countries-to-advanced-computing-license-requirements-and-formally-rescinding-ai-diffusion-rule); [The Register [R]](https://theregister.com/off-prem/2026/11/17/us-extends-chip-sale-restrictions-to-more-asian-countries-to-reduce-risk-of-diversion-to-china/5310307); [w.media [R]](https://w.media/?p=45404); [Bloomberg Gov [R]](https://news.bgov.com/artificial-intelligence/asias-data-center-hotbed-hit-by-us-chip-curbs-as-trump-visits); [streamlinefeed [S, low quality]](https://streamlinefeed.co.ke/news/us-curbs-southeast-asia-ai-chip-exports-over-china-access)
  - Background: Jul 2025, Bloomberg reported US plans to curb AI chips to Malaysia and Thailand, without Indonesia at that time. — [Bloomberg [R]](https://www.bloomberg.com/news/articles/2025-07-04/us-plans-ai-chip-curbs-on-malaysia-thailand-over-china-concerns)
- About 21-28 Nov 2026: Nvidia reportedly told partners to hold AI server shipments to Indonesia, Malaysia, Singapore and Thailand. Dell and Supermicro told buyers Nvidia was not authorising their orders. — [Indonesia Business Post, 28 Nov 2026 [S/R]](https://indonesiabusinesspost.com/7937/markets-and-finance/nvidia-halts-ai-server-shipments-to-indonesia-and-three-other-southeast-asian-markets); [Katadata [R]](https://katadata.co.id/digital/gadget/6b08e61cebc4d/nvidia-setop-pengiriman-server-cip-ke-ri-airlangga-bantah-ada-re-ekspor-ke-cina)

*Indonesian government response*
- 16 Nov 2026: the Government Communication Agency told Bloomberg that officials are reviewing the rule, will seek industry input, and are developing a "strategic trade management framework" to allow legitimate trade while reducing diversion risk. No named official. — [w.media [R]](https://w.media/?p=45404)
- Coordinating Economy Minister Airlangga Hartarto said the curbs don't disrupt the Batam AI Factory and denied any re-export to China: chips are for data centres, "not to be sold abroad". — [Katadata [R]](https://katadata.co.id/digital/gadget/6b08e61cebc4d/nvidia-setop-pengiriman-server-cip-ke-ri-airlangga-bantah-ada-re-ekspor-ke-cina)
- Bisnis (27 Nov 2026) warns the ban risks investment certainty. — [Bisnis [R]](https://teknologi.bisnis.com/read/20261127/101/2025001/pelarangan-pengiriman-cip-ai-nvidia-berisiko-ganggu-kepastian-investasi-di-ri)

### Inferences

*(c) Match with doctrine*
- Behaviour matches bebas aktif literally: open doors to both stacks in the same sector (cloud and data centres), plus institutional joining on the China-leaning side (BRICS).
- Weak enforcement against diversion (Megaspeed, the GB200 rental loophole) made "neutral openness" function in practice as a conduit for China.
- The US has now converted that ambiguity into a cost: the licence requirement and shipment holds.
- Indonesia's response is to promise an export-control regime ("strategic trade management framework"). That is a move toward US norms under pressure, not a doctrine-driven one.

*(d) Signaling classification*
- **BRICS accession (Jan 2025):** institutional joining is a moderate **tied-hands** move TO China and the Global South. Exit would carry reputational costs. Framed for the US as non-exclusive, given parallel CPTPP and OECD bids [OECD BG-unverified], so deliberately ambiguous.
- **Courting Chinese cloud investment** (Huawei Cloud, Tencent, Alibaba): low cost to Indonesia, since the capital is foreign. A signal TO China, and **reducible**.
- **Batam Nvidia AI-factory courting:** mainly the investors' sunk cost, not the state's. Indonesia's own costs (permits, power, land) are **installment**-like. Signal TO the US and Nvidia.
- **Cooperating with the FBI request on Megaspeed and promising a strategic trade framework (Nov 2026):** a costly signal TO the US. A police raid against a firm with China links is an action, not talk. The promised export-control regime, if legislated, would be **tied hands / installment costs** (ongoing enforcement burden). Airlangga's denial of re-export is cheap talk.
- **US side:** the BIS licence rule is a US costly signal (TO Indonesia) that ambiguity will be priced. It imposes reducible costs on Indonesia, since licences can be granted.

### Gaps
- No direct Prabowo quote on bebas aktif or BRICS was retrieved.
- The Nvidia-Indosat Solo AI centre and any Nvidia Batam investment (US$4.5 bn?) are unconfirmed.
- Full Federal Register text of the 16 Nov 2026 BIS rule (exact effective date, thresholds) was not read.
- Any Indonesian adoption of Huawei Ascend chips or Chinese AI accelerators was not found.
- Data on Chinese involvement in Indonesian 5G or Danantara AI projects was not found.
- Whether Indonesia formally applied for licences or negotiated a carve-out after the rule was not found.

---

## Cross-country synthesis notes (for report writer)
- **Ranking of US-stack alignment, by behaviour:** India > Vietnam > Indonesia.
- **Ranking of doctrine-behaviour gap:** India's gap is largest; equidistance rhetoric overstates its tech equidistance. Vietnam's is smallest; segmented balancing is exactly what bamboo diplomacy describes. Indonesia's is intermediate; it lives the doctrine but is now paying for it.
- **US pricing of ambiguity (Nov 2026 BIS rule):** it hit Indonesia, not India or Vietnam, despite C4ADS naming India and Vietnam as diversion routes. That suggests US threat assessment followed visible large-scale diversion (Megaspeed, the GB200 rental), not doctrinal labels or BRICS membership per se. This is an inference.
- **Most "costly" signals:** India's Semiconductor Mission subsidies (sunk), Vietnam's transshipment commitment (tied hands), and Indonesia's Megaspeed cooperation (action under pressure). Most China-directed moves in all three are reducible or cheap talk: Tianjin rhetoric, fenced 5G contracts, cloud-investment courting. The exception is Indonesia's BRICS accession, a tied-hands-type institutional commitment.
