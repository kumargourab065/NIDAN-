/**
 * Exact PDF-faithful HTML layouts for all 9 NIDAN diagnostic report templates.
 * Uses TipTap-supported tags (<h3>, <p>, <ul><li>, <strong>, <em>, <u>) and &nbsp;
 * spacing so bold, italic, underline, bullets, alignment, and vertical spacing are
 * preserved identically in both the live TipTap editor and Print/PDF preview.
 */

const EXACT_TEMPLATE_HTML: Record<string, string> = {
  // 1. U/S OF ABDOMEN & PELVIS (Mr. JAIMINI RATH)
  'abdomen-pelvis': `
<p><strong>Imaging findings:</strong></p>
<h3><strong>LIVER :</strong></h3>
<p>Normal in size( 13.3cm ), outline <strong>and shows homogenously increased parenchymal echogenicity.</strong> No e/o any IHBR dilatation/ focal mass lesion seen. Portal vein is normal.</p>
<h3><strong>CBD :</strong></h3>
<p>Not dilated. No intraductal calculi noted.</p>
<h3><strong>GALLBLADDER :</strong></h3>
<p>Partially contracted.</p>
<h3><strong>PANCREAS :</strong></h3>
<p>Fatty infiltration of pancreas. Size-Normal. No e/o any SOL/calcification /Duct dilatation seen.</p>
<h3><strong>AORTA &amp; PARA-AORTIC AREA :</strong></h3>
<p>Aorta and IVC are normal. No mass lesion in para-aortic area.</p>
<h3><strong>SPLEEN :</strong></h3>
<p>Normal in size (8.4cm) and echotexture.</p>
<h3><strong>KIDNEYS :</strong></h3>
<p>Right Kidney measures &ndash; 10 x 4.3 cm. Left Kidney measures &ndash;10.2 x 4.9 cm. Parenchymal texture and thickness &ndash;normal. Cortico medullary differentiation is maintained. No e/o any SOL/ calculi / Hydronephrosis seen in both kidneys. Peri renal area-normal. Bilateral Ureters are not dilated.</p>
<h3><strong>URINARY BLADDER :</strong></h3>
<p>Distended with normal wall thickness. No diverticula / SOL seen /Calculus in lumen.</p>
<h3><strong>PROSTATE :</strong></h3>
<p>Normal in size, volume-19cc. Echotexture is homogenous with regular margin. No focal mass lesion is seen in the prostatic tissue.</p>
<p>&nbsp;</p>
<p>Right iliac fossa shows collapsed bowel loops. Appendix not visualized. No e/o localized abscess/ mass. Surrounding omentum is normal.</p>
<p>&nbsp;</p>
<p>No free fluid seen in the abdomen and pelvis.</p>
<p>&nbsp;</p>
<h3><strong>IMPRESSION :</strong></h3>
<ul>
  <li><p><strong>Grade-I fatty liver .</strong></p></li>
</ul>
<p>Suggested : Clinical Correlation.</p>
`.trim(),

  // 2. U/S AXILLA (LEFT) (Mrs. ARPITA SAMANTARAY)
  'axilla-left': `
<p><strong>IMAGING FINDINGS:</strong></p>
<p>&nbsp;</p>
<ul>
  <li><p><strong>Left axilla shows possible fibroglandular tissue of size ~ 15x11mm -? Ectopic breast tissue.</strong></p></li>
  <li><p>No edema / collection / mass.</p></li>
  <li><p>Muscles planes in axilla &ndash; Unremarkable.</p></li>
  <li><p>Axillary vessels &ndash; unremarkable.</p></li>
  <li><p>No enlarged axillary node seen.</p></li>
</ul>
<p>&nbsp;</p>
<p><strong>SUGGESTED : CLINICAL &amp; FNAC CORRELATION.</strong></p>
`.trim(),

  // 3. U/S SCROTUM WITH INGUINAL REGION (Mr. SUDEEP KUMAR OJHA)
  'scrotum-inguinal': `
<p><strong>Imaging findings:</strong></p>
<p>&nbsp;</p>
<p><strong>SCROTUM</strong></p>
<p>&nbsp;</p>
<h3><strong>RIGHT SCROTAL SAC:</strong></h3>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Right testis measures-42x28x22mm. Echotexture of right testis is normal. No SOL / echodiffering lesion seen.The mediastinum testes is visualised and appear normal. <strong>Mild free fluid seen in right T V T with floating debris.</strong> The head of right epididymis appears normal. No abnormal vascular structures seen in the epididymis. Scrotal skin thickness on right side is normal.</p>
<p>&nbsp;</p>
<h3><strong>LEFT SCROTAL SAC :</strong></h3>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Left testis measures- 42x26x21mm. Echotexture of left testis is normal. No SOL / echo differing lesion seen. The mediastinum testes is visualized and appear normal. <strong>Mild free fluid seen in left T V T with floating debris.</strong> The head of left epididymis appears normal. No abnormal vascular structures seen in the epididymis. Scrotal skin thickness on left side is normal.</p>
<p>&nbsp;</p>
<h3><strong>B/L INGUINAL REGION :</strong></h3>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;No e/o any defect in either inguinal region.</p>
<p>&nbsp;</p>
<h3><strong>IMPRESSION :</strong></h3>
<ul>
  <li><p><strong>BILATERAL MILD HYDROCELE WITH FLOATING DEBRIS.</strong></p></li>
</ul>
<p>&nbsp;</p>
<p>SUGGESTED : CLINICAL CORRELATION.</p>
`.trim(),

  // 4. U/S NECK (Mr. ROHAN KUMAR SAHOO)
  neck: `
<p><strong>IMAGING FINDINGS :</strong></p>
<p>&nbsp;</p>
<ul>
  <li><p>B/l thyroid lobes are normal in size and show <strong>diffusely heterogeneous parenchymal echotexture.</strong> No e/o any cystic change / calcification.</p></li>
</ul>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Right lobe measures&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;: 17x20mm</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Left lobe measures&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;: 20x20mm</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Isthmus measures&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;: 6.5mm</p>
<ul>
  <li><p>B/l parotid and submandibular glands are normal.</p></li>
  <li><p>No significant enlarged/necrotic cervical nodes.</p></li>
  <li><p>Vascular structures are normal on both sides.</p></li>
</ul>
<p>&nbsp;</p>
<h3><strong>IMPRESSION:</strong></h3>
<ul>
  <li><p><strong>DIFFUSELY HETEROGENEOUS THYROID PARENCHYMAL ECHOTEXTURE - TO R/O THYROIDITIS.</strong></p></li>
</ul>
<p>&nbsp;</p>
<p><strong>SUGGESTED : CLINICAL &amp; TFT CORRELATION.</strong></p>
`.trim(),

  // 5. U/S OF PELVIS + TVS (Mrs. ARPITA PANDA)
  'pelvis-tvs': `
<p><strong><u>U/S OF PELVIS + TVS</u></strong></p>
<p>&nbsp;</p>
<p><strong>IMAGING FINDINGS :</strong></p>
<p>&nbsp;</p>
<h3><strong>URINARY BLADDER :</strong></h3>
<p>Wall thickness- Normal. No diverticula/SOL seen in the lumen.</p>
<p>&nbsp;</p>
<h3><strong>UTERUS :</strong></h3>
<p>Anteverted. Measures-8.1x4.1x5.3cm. Myometrial echotexture is homogeneous. No myometrial SOL seen. Endometrial thickness measures &ndash;9mm.</p>
<p>&nbsp;</p>
<h3><strong>OVARIES :</strong></h3>
<p><strong><em>Left ovary measures&ndash;30x13mm and shows a corpus luteum of size 15x11mm.</em></strong></p>
<p><strong>Right adnexa shows heterogeneous lesion of size ~ 7.1x5.3cm showing mild vascularity on color doppler study.</strong></p>
<p><strong>Right ovary is not visualized separately.</strong></p>
<p>&nbsp;</p>
<p><strong>Mild to moderate fluid seen in POD with floating debris -? Hemoperitoneum.</strong></p>
<p>&nbsp;</p>
<h3><strong>IMPRESSION:</strong></h3>
<ul>
  <li><p><strong>RIGHT ADNEXAL HETEROGENEOUS LESION SHOWING MILD VASCULARITY ON COLOR DOPPLER STUDY - S/O RIGHT RUPTURED TUBAL ECTOPIC PREGNANCY.</strong></p></li>
  <li><p><strong>MILD TO MODERATE FLUID IN POD WITH FLOATING DEBRIS -? HEMOPERITONEUM.</strong></p></li>
</ul>
<p>&nbsp;</p>
<p>SUGGESTED : CLINICAL CORRELATION.</p>
`.trim(),

  // 6. U/S NT SCAN /1ST TRIMESTER ANOMALY SCAN (Mrs. KIRANBALA PATRA)
  'nt-scan': `
<p><strong>(L.M.P &ndash; 14.10.2026&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;P.O.G 10WKS&nbsp;&nbsp;5DAYS&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;E.D.D-21.07.2027)</strong></p>
<p>&nbsp;</p>
<p><strong>Imaging findings:</strong></p>
<p>&nbsp;</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Uterus is enlarged, anteverted &amp; gravid showing a viable foetus.</p>
<p>&nbsp;</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>FOETAL STUDY :</strong></p>
<p>&nbsp;</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>NUMBER</strong>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;: Single. Viable.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>CARDIAC ACTIVITY</strong>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;: <strong>175</strong> beats /min.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>MOVEMENT</strong>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;: Present.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>C.R.L : 44.7MM&nbsp;&nbsp;&nbsp;&nbsp;G .A - 11WKS 2DAYS +/-5DAYS.&nbsp;&nbsp;E.D.D- 17.07.2027.</strong></p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>AMNIOTIC FLUID</strong>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;: Adequate.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>PLACENTA</strong>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;: Developing Posteriorly.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>CERVIX</strong>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;: Normal( 36mm). Internal OS is closed.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>OVARIES</strong>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;: Both ovaries appear normal in size and echotexture.</p>
<p>&nbsp;</p>
<p><strong>Nuchal thickness-1.4mm.</strong></p>
<p><strong>Nasal bone is visualized (1.6mm).</strong></p>
<p><strong>No e/o omphalocele / gastroschisis.</strong></p>
<p>&nbsp;</p>
<h3><strong>IMPRESSION :</strong></h3>
<ul>
  <li><p><strong>INTRAUTERINE GESTATION WITH A SINGLE LIVE &amp; ACTIVE FOETUS OF G.A 11WKS 2DAYS.</strong></p></li>
  <li><p><strong>LIQUOR VOLUME IS ADEQUATE AT PRESENT.</strong></p></li>
</ul>
<p>&nbsp;</p>
<p>SUGGESTED : CLINICAL CORRELATION.</p>
<p>&nbsp;</p>
<p>Declaration: I have neither detected nor disclosed the sex of the foetus of the pregnant women or to any body in any manner.</p>
`.trim(),

  // 7. U/S K U B (Mr. GIRIJA SANKAR MISHRA)
  kub: `
<p><strong>Imaging findings:</strong></p>
<p>&nbsp;</p>
<h3><strong>KIDNEYS :</strong></h3>
<p>Right Kidney measures &ndash;9.5 x 5.0cm. Left Kidney measures &ndash;9.2 x 5.2cm. Parenchymal texture and thickness&ndash;normal. Cortico medullary differentiation is maintained <strong>Small simple renal cortical cyst of size 6.3 x 5.7mm is noted in mid pole of right kidney. A tringle shaped an echogenic fluid collection measuring 43 x 22 x 53mm, (vol:-26.9cc) is noted along the lower pole of right kidney in the perinephric spaces-? Nature.</strong> No e/o any calculi/ Hydronephrosis seen in both kidneys. Peri renal area-normal. Both ureters are not dilated.</p>
<p>&nbsp;</p>
<h3><strong>URINARY BLADDER :</strong></h3>
<p><strong>Distended with mild diffuse UB wall thickening (max. thickness 5.7mm).</strong> No diverticula/SOL / calculi seen in lumen. <strong>Prevoid-145cc. Postvoid-9cc(Insignificant).</strong></p>
<p>&nbsp;</p>
<h3><strong>PROSTATE :</strong></h3>
<p><strong>Enlarged in size, Volume-35cc.</strong> Echotexture is homogenous with regular margin. No focal mass lesion is seen in the prostatic tissue.</p>
<p>&nbsp;</p>
<p>No free fluid seen in the abdomen and pelvis.</p>
<p>&nbsp;</p>
<h3><strong>IMPRESSION :</strong></h3>
<ul>
  <li><p><strong>TRINGLE SHAPED AN ECHOGENIC FLUID COLLECTION NOTED ALONG THE LOWER POLE OF RIGHT KIDNEY IN THE PERINEPHRIC SPACES-? NATURE.</strong></p></li>
  <li><p><strong>SMALL RIGHT RENAL SIMPLE CORTICAL CYST.</strong></p></li>
  <li><p><strong>GRADE-I PROSTATOMEGALY.</strong></p></li>
  <li><p><strong>MILD DIFFUSE UB WALL THICKENING (NEEDS URINE RE/ME CORRELATIONS).</strong></p></li>
</ul>
<p>&nbsp;</p>
<p>SUGGESTED : CLINICAL CORRELATION.</p>
`.trim(),

  // 8. U/S ELASTOGRAPHY / FIBROSCAN OF LIVER (Mr. SAMBIT RATH)
  'elastography-liver': `
<p><strong>IMAGING FINDINGS:</strong></p>
<p>&nbsp;</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>Liver: Enlarged ( 16.3cm) in long axis at MCL.</strong></p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>Parenchymal echotexture &ndash; Increased.</strong></p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Surface &ndash; Smooth.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Mass lesion &ndash; Nil.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;IHD dilatation &ndash; Nil.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Portal vein - Normal (8.5cm).</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>SWE (Shear Wave Elastography mean value) &ndash; 6.7 kpa. Fat fraction is 14.9 %</strong></p>
<p>&nbsp;</p>
<p><strong>VALUES</strong>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>METAVIR SCORE</strong>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>STAGE</strong></p>
<p><strong>1-5kPa</strong>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&lt;=F0&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;NO FIBROSIS</p>
<p><strong>5.1-7.1 kPa</strong>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&lt;=F1&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;MILD FIBROSIS</p>
<p><strong>&gt;7.1 kPa</strong>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&lt;=F2&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;SIGNIFICANT FIBROSIS</p>
<p><strong>&gt;9.5 kPa</strong>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&lt;=F3&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;SEVERE FIBROSIS</p>
<p><strong>&gt;12.5 kPa</strong>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;F4&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;CIRRHOSIS</p>
<p>&nbsp;</p>
<h3><strong>IMPRESSION : FINDINGS S/O -</strong></h3>
<ul>
  <li><p><strong>Hepatomegaly with grade II fatty infiltration.</strong></p></li>
  <li><p><strong>Mild hepatic fibrosis.</strong></p></li>
</ul>
<p>&nbsp;</p>
<p>SUGGESTED : CLINICAL CORRELATION.</p>
`.trim(),

  // 9. U/S TIFFA / ANOMALY SCAN (Mrs. AMBIKA PRADHAN)
  'tiffa-anomaly': `
<p><strong>LIMITED TIFFA SCAN</strong></p>
<p>&nbsp;</p>
<p><strong>(L.M.P &ndash;04.07.2026&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;P.O.G 25 WKS 3 DAY&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;E.D.D-10.04.2027)</strong></p>
<p>&nbsp;</p>
<p><strong>Imaging findings:</strong></p>
<p>&nbsp;</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Shows intra uterine gestation with a single live and active foetus.</p>
<p>&nbsp;</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>FOETUS :</strong></p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>Presentation - Variable.</strong> Foetal body movement, limb movements are appreciated and appear normal.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>F.H.R : 146</strong> Beats/min, regular</p>
<p>&nbsp;</p>
<p>BIOMETRY :</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;B P D&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;65MM.&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;26WKS.&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;2DAYS.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;H C&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;241MM.&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;26WKS.&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;1DAYS.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;A C&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;222MM.&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;26WKS.&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;4DAYS.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;F L&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;48MM.&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;26WKS.&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;3DAYS.</p>
<p>&nbsp;</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>C.G.A : 26 WKS. 3 DAYS.+/-1WK. E.D.D &ndash; 03.04.2027</strong></p>
<p>&nbsp;</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>MORPHOLOGY&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;:</strong></p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Situs- Normal</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Intra cranial structures - Lateral ventricles- Normal (width of posterior horn-3.6mm).</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Cerebellum &amp; Cerebrum-Normal. Transcerebellar distance- 27.9mm.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Cisterna magna &ndash; Normal (depth- 7.0mm).</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Facial structures- Normal.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Nasal bone is visualized and measures-8 mm.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Trans occular distance&ndash;14.5mm. Inter ocular distance &ndash; 14.9mm.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Spine &ndash; Normal.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Stomach bubble is normal.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Kidney &amp; U B are visualized &ndash; Normal.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Cardia- 4 chamber view &amp; Diaphragm-Normal.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;LVOT &amp; RVOT &ndash;Normal.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Aortic arch &ndash; Normal.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Extremities- Normal.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;No gross congenital anomalies could be detected.</p>
<p>&nbsp;</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>WEIGHT</strong>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;: As per FL,AC and BPD (Headlock ) - <strong>945 gms +/- 10%.</strong></p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>LIQUOR</strong>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;: Adequate.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>PLACENTA</strong>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;: <strong>Posterior</strong> and not low lying. <strong>Grade &ndash; 0.</strong></p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>CERVIX</strong>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;: Not dilated and it measures - (41 mm). Internal OS is closed.</p>
<p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>Umbilical cord show 3 Vessels and normal insertion into placenta.</strong></p>
<p>&nbsp;</p>
<p><u>Note :</u></p>
<p>* All anomalies cannot be detected by 2D USG examination due to technical limitations.</p>
<p>* Complex cardiac anomalies may not necessarily be detected at every examination. Fetal Echocardiography is hence recommended.</p>
<p>* Polyactyly and Syndactyly cannot always be diagnosed antenataly.</p>
<p>* Isolated unilateral cleft lip and clefts in soft palate cannot diagnosed on USG.</p>
<p>* Subtle anomalies manifesting in late trimester cannot be detected in earlier scans.</p>
<p>&nbsp;</p>
<h3><strong>IMPRESSION : FINDINGS SHOW-</strong></h3>
<ul>
  <li><p><strong>INTRAUTERINE GESTATION WITH A SINGLE LIVE FOETUS OF 26 WKS 3 DAYS+1WK. U/S E.D.D- 03.04.2027.</strong></p></li>
  <li><p><strong>LIQUOR VOLUME IS ADEQUATE AT PRESENT.</strong></p></li>
  <li><p><strong>NO GROSS CONGENITAL ANOMALIES DETECTED.</strong></p></li>
</ul>
<p>&nbsp;</p>
<p>Declaration: I have neither detected nor disclosed t he sex of the foetus of the pregnant women or to any body in any manner.</p>
`.trim(),
};

export function getExactTemplateHtml(templateId: string): string | null {
  return EXACT_TEMPLATE_HTML[templateId] || null;
}
