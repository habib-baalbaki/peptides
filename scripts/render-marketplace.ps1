Add-Type -AssemblyName System.Drawing

$targetW = 1080
$targetH = 1080
$outDir = "c:\Users\Habib\projects\peptides\social-media\marketplace"
if (-not (Test-Path $outDir)) { New-Item -ItemType Directory -Path $outDir -Force | Out-Null }

function Draw-RoundedRectangle($graphics, $brush, $pen, [float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddArc($x, $y, ($r * 2), ($r * 2), 180, 90)
    $path.AddArc(($x + $w - $r * 2), $y, ($r * 2), ($r * 2), 270, 90)
    $path.AddArc(($x + $w - $r * 2), ($y + $h - $r * 2), ($r * 2), ($r * 2), 0, 90)
    $path.AddArc($x, ($y + $h - $r * 2), ($r * 2), ($r * 2), 90, 90)
    $path.CloseFigure()
    if ($brush) { $graphics.FillPath($brush, $path) }
    if ($pen) { $graphics.DrawPath($pen, $path) }
    $path.Dispose()
}

function Save-JpgHighQuality($bitmap, $path) {
    $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
    $encParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
    $encParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, 95L)
    $bitmap.Save($path, $codec, $encParams)
}

function New-DarkCanvas() {
    $bmp = New-Object System.Drawing.Bitmap($targetW, $targetH, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

    $rectFull = New-Object System.Drawing.Rectangle(0, 0, $targetW, $targetH)
    $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        (New-Object System.Drawing.PointF(0, 0)),
        (New-Object System.Drawing.PointF($targetW, $targetH)),
        [System.Drawing.Color]::FromArgb(255, 10, 15, 26),
        [System.Drawing.Color]::FromArgb(255, 17, 24, 39)
    )
    $g.FillRectangle($bgBrush, $rectFull)
    $bgBrush.Dispose()

    $glow1 = New-Object System.Drawing.Drawing2D.GraphicsPath
    $glow1.AddEllipse(620, -180, 620, 620)
    $gb1 = New-Object System.Drawing.Drawing2D.PathGradientBrush($glow1)
    $gb1.CenterColor = [System.Drawing.Color]::FromArgb(48, 6, 182, 212)
    $gb1.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 10, 15, 26))
    $g.FillPath($gb1, $glow1)
    $gb1.Dispose(); $glow1.Dispose()

    $glow2 = New-Object System.Drawing.Drawing2D.GraphicsPath
    $glow2.AddEllipse(-180, 640, 580, 580)
    $gb2 = New-Object System.Drawing.Drawing2D.PathGradientBrush($glow2)
    $gb2.CenterColor = [System.Drawing.Color]::FromArgb(35, 52, 211, 153)
    $gb2.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 10, 15, 26))
    $g.FillPath($gb2, $glow2)
    $gb2.Dispose(); $glow2.Dispose()

    return @{ Bmp = $bmp; G = $g }
}

# =========================================================
# IMAGE 1: Marketplace Cover (Hero + Featured Vials)
# =========================================================
$c1 = New-DarkCanvas
$bmp1 = $c1.Bmp; $g1 = $c1.G

$brushWhite = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$brushCyan = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 56, 189, 248))
$brushEmerald = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 52, 211, 153))
$brushGray = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 203, 213, 225))
$brushMuted = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 148, 163, 184))
$brushAmber = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 251, 191, 36))

# Top Pill
$pillBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(55, 6, 182, 212))
$pillPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(180, 6, 182, 212), 2)
Draw-RoundedRectangle $g1 $pillBg $pillPen 72 56 490 42 21
$pillBg.Dispose(); $pillPen.Dispose()

$fontPill = New-Object System.Drawing.Font("Segoe UI", 11.5, [System.Drawing.FontStyle]::Bold)
$g1.DrawString("CANADIAN-BASED  •  JANOSHIK COA VERIFIED", $fontPill, $brushCyan, 96, 67)

# Top-right promo tag
$g1.DrawString("FROM `$30 CAD", $fontPill, $brushEmerald, 885, 67)
$fontPill.Dispose()

# Headline (big and legible in Marketplace grid thumbnail)
$fontTitle = New-Object System.Drawing.Font("Segoe UI Black", 42, [System.Drawing.FontStyle]::Bold)
$g1.DrawString("NXT CANADA", $fontTitle, $brushWhite, 68, 114)
$g1.DrawString("RESEARCH PEPTIDES", $fontTitle, $brushEmerald, 68, 182)
$fontTitle.Dispose()

$fontSub = New-Object System.Drawing.Font("Segoe UI Semibold", 15.5, [System.Drawing.FontStyle]::Bold)
$g1.DrawString("HPLC + MS Lab Tested  |  Tracked Xpresspost Across Canada  |  Free 3 mL BAC Water", $fontSub, $brushGray, 72, 260)
$fontSub.Dispose()

# 3 Large Showcase Vial Cards (clean white framed vials + clear pricing)
$showcase = @(
    @{ Name = "BPC-157"; Size = "10 mg"; Price = "`$60 CAD"; Img = "c:\Users\Habib\projects\peptides\assets\img\bpc157.jpg"; Tag = "BEST SELLER"; Accent = [System.Drawing.Color]::FromArgb(255, 56, 189, 248) },
    @{ Name = "KLOW Blend"; Size = "80 mg"; Price = "`$80 CAD"; Img = "c:\Users\Habib\projects\peptides\assets\img\klow.jpg"; Tag = "JANOSHIK COA"; Accent = [System.Drawing.Color]::FromArgb(255, 52, 211, 153) },
    @{ Name = "GLOW Blend"; Size = "70 mg"; Price = "`$100 CAD"; Img = "c:\Users\Habib\projects\peptides\assets\img\glow.jpg"; Tag = "JANOSHIK COA"; Accent = [System.Drawing.Color]::FromArgb(255, 52, 211, 153) }
)

$cardW = 296
$cardH = 440
$gap = 24
$startX = 72
$startY = 316

$fontCardName = New-Object System.Drawing.Font("Segoe UI", 16.5, [System.Drawing.FontStyle]::Bold)
$fontCardSize = New-Object System.Drawing.Font("Segoe UI", 12, [System.Drawing.FontStyle]::Bold)
$fontCardPrice = New-Object System.Drawing.Font("Segoe UI Black", 20, [System.Drawing.FontStyle]::Bold)
$fontTag = New-Object System.Drawing.Font("Segoe UI", 9.5, [System.Drawing.FontStyle]::Bold)

for ($i = 0; $i -lt $showcase.Count; $i++) {
    $item = $showcase[$i]
    $cx = $startX + $i * ($cardW + $gap)
    $cy = $startY

    $cBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(220, 24, 33, 47))
    $cPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(110, 51, 65, 85), 1.5)
    Draw-RoundedRectangle $g1 $cBg $cPen $cx $cy $cardW $cardH 20
    $cBg.Dispose(); $cPen.Dispose()

    # White rounded vial frame
    $boxX = $cx + 20
    $boxY = $cy + 20
    $boxW = $cardW - 40
    $boxH = 262
    $wBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 248, 250, 252))
    Draw-RoundedRectangle $g1 $wBrush $null $boxX $boxY $boxW $boxH 14
    $wBrush.Dispose()

    $srcImg = [System.Drawing.Image]::FromFile($item.Img)
    $pad = 14
    $avW = $boxW - ($pad * 2)
    $avH = $boxH - ($pad * 2)
    $scale = [Math]::Min($avW / $srcImg.Width, $avH / $srcImg.Height)
    $dw = [int]($srcImg.Width * $scale)
    $dh = [int]($srcImg.Height * $scale)
    $dx = $boxX + [int](($boxW - $dw) / 2)
    $dy = $boxY + [int](($boxH - $dh) / 2)
    $g1.DrawImage($srcImg, $dx, $dy, $dw, $dh)
    $srcImg.Dispose()

    # Tag pill
    $tBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(40, $item.Accent.R, $item.Accent.G, $item.Accent.B))
    $tPen = New-Object System.Drawing.Pen($item.Accent, 1)
    Draw-RoundedRectangle $g1 $tBg $tPen ($cx + 20) ($cy + 296) 132 24 8
    $tBg.Dispose(); $tPen.Dispose()
    $tBrush = New-Object System.Drawing.SolidBrush($item.Accent)
    $g1.DrawString($item.Tag, $fontTag, $tBrush, ($cx + 30), ($cy + 300))
    $tBrush.Dispose()

    # Name, Size, Price
    $g1.DrawString($item.Name, $fontCardName, $brushWhite, ($cx + 20), ($cy + 332))
    $g1.DrawString($item.Size, $fontCardSize, $brushCyan, ($cx + 20), ($cy + 365))
    $g1.DrawString($item.Price, $fontCardPrice, $brushEmerald, ($cx + 20), ($cy + 392))
}

$fontCardName.Dispose(); $fontCardSize.Dispose(); $fontCardPrice.Dispose(); $fontTag.Dispose()

# Feature Strip above footer
$stripBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(180, 15, 23, 42))
$stripPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(90, 56, 189, 248), 1.5)
Draw-RoundedRectangle $g1 $stripBg $stripPen 72 784 936 74 16
$stripBg.Dispose(); $stripPen.Dispose()

$fontStrip = New-Object System.Drawing.Font("Segoe UI", 13.5, [System.Drawing.FontStyle]::Bold)
$g1.DrawString("20% OFF FIRST ORDER", $fontStrip, $brushCyan, 102, 809)
$g1.DrawString("•   22 RESEARCH COMPOUNDS", $fontStrip, $brushWhite, 376, 809)
$g1.DrawString("•   FREE SHIPPING `$300+", $fontStrip, $brushAmber, 710, 809)
$fontStrip.Dispose()

# Bottom CTA & Compliance Footer
$btnPath = New-Object System.Drawing.Drawing2D.GraphicsPath
$r = 16; $bx = 72; $by = 890; $bw = 380; $bh = 74
$btnPath.AddArc($bx, $by, $r*2, $r*2, 180, 90)
$btnPath.AddArc($bx + $bw - $r*2, $by, $r*2, $r*2, 270, 90)
$btnPath.AddArc($bx + $bw - $r*2, $by + $bh - $r*2, $r*2, $r*2, 0, 90)
$btnPath.AddArc($bx, $by + $bh - $r*2, $r*2, $r*2, 90, 90)
$btnPath.CloseFigure()
$btnBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    (New-Object System.Drawing.PointF([float]$bx, [float]$by)),
    (New-Object System.Drawing.PointF([float]($bx + $bw), [float]$by)),
    [System.Drawing.Color]::FromArgb(255, 6, 182, 212),
    [System.Drawing.Color]::FromArgb(255, 37, 99, 235)
)
$g1.FillPath($btnBrush, $btnPath)
$btnBrush.Dispose(); $btnPath.Dispose()

$fontBtn = New-Object System.Drawing.Font("Segoe UI Black", 18, [System.Drawing.FontStyle]::Bold)
$g1.DrawString("nxtcanada.ca  |  DM", $fontBtn, $brushWhite, 118, 910)
$fontBtn.Dispose()

$fontFootRight = New-Object System.Drawing.Font("Segoe UI", 13, [System.Drawing.FontStyle]::Bold)
$g1.DrawString("Message on Facebook or visit nxtcanada.ca", $fontFootRight, $brushGray, 480, 902)
$fontFootRuo = New-Object System.Drawing.Font("Segoe UI", 12, [System.Drawing.FontStyle]::Regular)
$g1.DrawString("For laboratory research use only.", $fontFootRuo, $brushMuted, 480, 932)
$fontFootRight.Dispose(); $fontFootRuo.Dispose()

Save-JpgHighQuality $bmp1 (Join-Path $outDir "01-marketplace-cover.jpg")
$g1.Dispose(); $bmp1.Dispose()

# =========================================================
# IMAGE 2: Marketplace Menu & Lab Verification Slide
# =========================================================
$c2 = New-DarkCanvas
$bmp2 = $c2.Bmp; $g2 = $c2.G

$pillBg2 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(55, 6, 182, 212))
$pillPen2 = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(180, 6, 182, 212), 2)
Draw-RoundedRectangle $g2 $pillBg2 $pillPen2 72 56 440 42 21
$pillBg2.Dispose(); $pillPen2.Dispose()

$fontPill2 = New-Object System.Drawing.Font("Segoe UI", 11.5, [System.Drawing.FontStyle]::Bold)
$g2.DrawString("FULL CATALOGUE & PRICING (CAD)", $fontPill2, $brushCyan, 96, 67)
$g2.DrawString("LOT-MATCHED COAs", $fontPill2, $brushEmerald, 830, 67)
$fontPill2.Dispose()

$fontTitle2 = New-Object System.Drawing.Font("Segoe UI Black", 36, [System.Drawing.FontStyle]::Bold)
$g2.DrawString("RESEARCH LINEUP", $fontTitle2, $brushWhite, 68, 114)
$g2.DrawString("& LAB VERIFICATION", $fontTitle2, $brushEmerald, 68, 174)
$fontTitle2.Dispose()

# Two-column catalogue panels
$leftPanelBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(215, 24, 33, 47))
$panelPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(100, 51, 65, 85), 1.5)
Draw-RoundedRectangle $g2 $leftPanelBg $panelPen 72 256 456 590 20
Draw-RoundedRectangle $g2 $leftPanelBg $panelPen 552 256 456 590 20
$leftPanelBg.Dispose(); $panelPen.Dispose()

$fontSec = New-Object System.Drawing.Font("Segoe UI", 14, [System.Drawing.FontStyle]::Bold)
$fontRowName = New-Object System.Drawing.Font("Segoe UI", 13.5, [System.Drawing.FontStyle]::Bold)
$fontRowPrice = New-Object System.Drawing.Font("Segoe UI", 13.5, [System.Drawing.FontStyle]::Bold)

$leftItems = @(
    @{ Label = "GHK-Cu (50 mg)"; Price = "`$30" },
    @{ Label = "GHK-Cu (100 mg)"; Price = "`$55" },
    @{ Label = "BPC-157 (10 mg)"; Price = "`$60" },
    @{ Label = "TB-500 (10 mg)"; Price = "`$75" },
    @{ Label = "BPC-157 + TB-500 (10 mg)"; Price = "`$70" },
    @{ Label = "GLOW Blend (70 mg)"; Price = "`$100" },
    @{ Label = "KLOW Blend (80 mg)"; Price = "`$80" },
    @{ Label = "CJC-1295 + Ipa (10 mg)"; Price = "`$70" },
    @{ Label = "Ipamorelin (5 mg)"; Price = "`$60" },
    @{ Label = "GHRP-6 (10 mg)"; Price = "`$60" }
)

$rightItems = @(
    @{ Label = "Tesamorelin (5 mg)"; Price = "`$70" },
    @{ Label = "MOTS-c (10 mg)"; Price = "`$65" },
    @{ Label = "SS-31 (10 mg)"; Price = "`$70" },
    @{ Label = "NAD+ (500 mg)"; Price = "`$65" },
    @{ Label = "PT-141 (10 mg)"; Price = "`$65" },
    @{ Label = "Kisspeptin-10 (10 mg)"; Price = "`$70" },
    @{ Label = "DSIP (5 mg)"; Price = "`$60" },
    @{ Label = "Selank (10 mg)"; Price = "`$60" },
    @{ Label = "Semax (10 mg)"; Price = "`$50" },
    @{ Label = "BAC Water (3 mL)"; Price = "FREE" }
)

$g2.DrawString("TISSUE, BLENDS & GH AXIS", $fontSec, $brushCyan, 100, 282)
$g2.DrawString("LONGEVITY, NEURO & LAB", $fontSec, $brushCyan, 580, 282)

$divPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(70, 148, 163, 184), 1)
$g2.DrawLine($divPen, 100, 320, 500, 320)
$g2.DrawLine($divPen, 580, 320, 980, 320)

for ($i = 0; $i -lt $leftItems.Count; $i++) {
    $ry = 338 + $i * 49
    $g2.DrawString($leftItems[$i].Label, $fontRowName, $brushWhite, 100, $ry)
    $g2.DrawString($leftItems[$i].Price, $fontRowPrice, $brushEmerald, 444, $ry)
    if ($i -lt ($leftItems.Count - 1)) {
        $g2.DrawLine($divPen, 100, ($ry + 38), 500, ($ry + 38))
    }
}

for ($i = 0; $i -lt $rightItems.Count; $i++) {
    $ry = 338 + $i * 49
    $g2.DrawString($rightItems[$i].Label, $fontRowName, $brushWhite, 580, $ry)
    $pBrush = if ($rightItems[$i].Price -eq "FREE") { $brushAmber } else { $brushEmerald }
    $g2.DrawString($rightItems[$i].Price, $fontRowPrice, $pBrush, 920, $ry)
    if ($i -lt ($rightItems.Count - 1)) {
        $g2.DrawLine($divPen, 580, ($ry + 38), 980, ($ry + 38))
    }
}

$divPen.Dispose(); $fontSec.Dispose(); $fontRowName.Dispose(); $fontRowPrice.Dispose()

# Footer bar on slide 2
$footBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(200, 15, 23, 42))
$footPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(100, 52, 211, 153), 1.5)
Draw-RoundedRectangle $g2 $footBg $footPen 72 874 936 132 18
$footBg.Dispose(); $footPen.Dispose()

$fontF1 = New-Object System.Drawing.Font("Segoe UI", 15, [System.Drawing.FontStyle]::Bold)
$fontF2 = New-Object System.Drawing.Font("Segoe UI", 12.5, [System.Drawing.FontStyle]::Regular)
$g2.DrawString("Independent Janoshik Analytical COAs (HPLC + MS) at nxtcanada.ca/lab-results", $fontF1, $brushWhite, 102, 898)
$g2.DrawString("Same-day Canadian dispatch before 2 PM ET  |  20% off first order  |  For laboratory research use only.", $fontF2, $brushGray, 102, 944)
$fontF1.Dispose(); $fontF2.Dispose()

Save-JpgHighQuality $bmp2 (Join-Path $outDir "02-marketplace-catalog.jpg")
$g2.Dispose(); $bmp2.Dispose()

$brushWhite.Dispose(); $brushCyan.Dispose(); $brushEmerald.Dispose(); $brushGray.Dispose(); $brushMuted.Dispose(); $brushAmber.Dispose()

Write-Output "Rendered Marketplace graphics to $outDir"
