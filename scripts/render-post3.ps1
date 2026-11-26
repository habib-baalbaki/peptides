Add-Type -AssemblyName System.Drawing

$targetW = 1080
$targetH = 1080
$outDir = "c:\Users\Habib\projects\peptides\social-media\posts"
if (-not (Test-Path $outDir)) { New-Item -ItemType Directory -Path $outDir -Force | Out-Null }
$destPath = Join-Path $outDir "post3_bestsellers.jpg"

$bmp = New-Object System.Drawing.Bitmap($targetW, $targetH, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)

$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

# 1. Background: Deep rich dark slate gradient
$rectFull = New-Object System.Drawing.Rectangle(0, 0, $targetW, $targetH)
$bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    (New-Object System.Drawing.PointF(0, 0)),
    (New-Object System.Drawing.PointF($targetW, $targetH)),
    [System.Drawing.Color]::FromArgb(255, 10, 15, 26),
    [System.Drawing.Color]::FromArgb(255, 17, 24, 39)
)
$g.FillRectangle($bgBrush, $rectFull)
$bgBrush.Dispose()

# Subtle radial glows
$glowPath1 = New-Object System.Drawing.Drawing2D.GraphicsPath
$glowPath1.AddEllipse(620, -180, 620, 620)
$glowBrush1 = New-Object System.Drawing.Drawing2D.PathGradientBrush($glowPath1)
$glowBrush1.CenterColor = [System.Drawing.Color]::FromArgb(45, 6, 182, 212)
$glowBrush1.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 10, 15, 26))
$g.FillPath($glowBrush1, $glowPath1)
$glowBrush1.Dispose(); $glowPath1.Dispose()

$glowPath2 = New-Object System.Drawing.Drawing2D.GraphicsPath
$glowPath2.AddEllipse(-180, 640, 580, 580)
$glowBrush2 = New-Object System.Drawing.Drawing2D.PathGradientBrush($glowPath2)
$glowBrush2.CenterColor = [System.Drawing.Color]::FromArgb(35, 52, 211, 153)
$glowBrush2.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 10, 15, 26))
$g.FillPath($glowBrush2, $glowPath2)
$glowBrush2.Dispose(); $glowPath2.Dispose()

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

# 2. Top Category Pill
$pillBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(55, 6, 182, 212))
$pillBorder = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(180, 6, 182, 212), 2)
Draw-RoundedRectangle $g $pillBg $pillBorder 72 60 440 42 21
$pillBg.Dispose(); $pillBorder.Dispose()

$fontPill = New-Object System.Drawing.Font("Segoe UI", 11.5, [System.Drawing.FontStyle]::Bold)
$brushCyan = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 56, 189, 248))
$g.DrawString("NXT PEPTIDES CANADA  |  BEST SELLERS", $fontPill, $brushCyan, 96, 70)
$fontPill.Dispose()

# Brand badge top right
$fontBrand = New-Object System.Drawing.Font("Segoe UI", 12, [System.Drawing.FontStyle]::Bold)
$brushWhite = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$brushMuted = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(200, 148, 163, 184))
$g.DrawString("20% OFF FIRST ORDER", $fontBrand, $brushCyan, 795, 70)
$fontBrand.Dispose()

# 3. Main Title
$fontTitle = New-Object System.Drawing.Font("Segoe UI Black", 38, [System.Drawing.FontStyle]::Bold)
$g.DrawString("MOST REQUESTED", $fontTitle, $brushWhite, 68, 120)
$brushEmerald = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 52, 211, 153))
$g.DrawString("RESEARCH PEPTIDES", $fontTitle, $brushEmerald, 68, 182)
$fontTitle.Dispose()

# Subtitle
$fontSub = New-Object System.Drawing.Font("Segoe UI Semibold", 15.5, [System.Drawing.FontStyle]::Bold)
$brushGray = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 203, 213, 225))
$g.DrawString("Shipped from Canada  |  Janoshik-tested  |  Free 3 mL BAC Water with every order", $fontSub, $brushGray, 72, 255)
$fontSub.Dispose()

# 4. 2x2 Product Grid
$products = @(
    @{
        Name = "BPC-157";
        Size = "10 mg";
        Price = "`$60 CAD";
        Sub = "Tissue & repair research";
        Badge = "BEST SELLER";
        Color = [System.Drawing.Color]::FromArgb(255, 56, 189, 248);
        Img = "c:\Users\Habib\projects\peptides\assets\img\bpc157.jpg"
    },
    @{
        Name = "BPC-157 + TB-500";
        Size = "10 mg";
        Price = "`$70 CAD";
        Sub = "Two-peptide repair blend";
        Badge = "BEST SELLER";
        Color = [System.Drawing.Color]::FromArgb(255, 56, 189, 248);
        Img = "c:\Users\Habib\projects\peptides\assets\img\bpc157-tb500.jpg"
    },
    @{
        Name = "GLOW";
        Size = "70 mg";
        Price = "`$100 CAD";
        Sub = "GHK-Cu + BPC-157 + TB-500";
        Badge = "JANOSHIK COA";
        Color = [System.Drawing.Color]::FromArgb(255, 52, 211, 153);
        Img = "c:\Users\Habib\projects\peptides\assets\img\glow.jpg"
    },
    @{
        Name = "KLOW";
        Size = "80 mg";
        Price = "`$80 CAD";
        Sub = "GHK-Cu + KPV + BPC + TB-500";
        Badge = "JANOSHIK COA";
        Color = [System.Drawing.Color]::FromArgb(255, 52, 211, 153);
        Img = "c:\Users\Habib\projects\peptides\assets\img\klow.jpg"
    }
)

$fontPName = New-Object System.Drawing.Font("Segoe UI", 16, [System.Drawing.FontStyle]::Bold)
$fontPSize = New-Object System.Drawing.Font("Segoe UI", 12, [System.Drawing.FontStyle]::Bold)
$fontPSub = New-Object System.Drawing.Font("Segoe UI", 11.5, [System.Drawing.FontStyle]::Regular)
$fontPPrice = New-Object System.Drawing.Font("Segoe UI Black", 19, [System.Drawing.FontStyle]::Bold)
$fontBadge = New-Object System.Drawing.Font("Segoe UI", 9.5, [System.Drawing.FontStyle]::Bold)

$cardW = 456
$cardH = 265
$gapX = 24
$gapY = 22
$startX = 72
$startY = 310

for ($i = 0; $i -lt $products.Count; $i++) {
    $p = $products[$i]
    $col = $i % 2
    $row = [Math]::Floor($i / 2)
    $cx = $startX + $col * ($cardW + $gapX)
    $cy = $startY + $row * ($cardH + $gapY)

    # Card container
    $cBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(215, 24, 33, 47))
    $cBorder = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(100, 51, 65, 85), 1.5)
    Draw-RoundedRectangle $g $cBg $cBorder $cx $cy $cardW $cardH 18
    $cBg.Dispose(); $cBorder.Dispose()

    # White rounded image frame on the left inside the card
    $imgBoxX = $cx + 18
    $imgBoxY = $cy + 18
    $imgBoxW = 132
    $imgBoxH = 229
    $whiteBoxBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 248, 250, 252))
    Draw-RoundedRectangle $g $whiteBoxBrush $null $imgBoxX $imgBoxY $imgBoxW $imgBoxH 12
    $whiteBoxBrush.Dispose()

    # Draw product vial image centered inside white box
    $srcImg = [System.Drawing.Image]::FromFile($p.Img)
    $pad = 12
    $availW = $imgBoxW - ($pad * 2)
    $availH = $imgBoxH - ($pad * 2)
    $scale = [Math]::Min($availW / $srcImg.Width, $availH / $srcImg.Height)
    $drawW = [int]($srcImg.Width * $scale)
    $drawH = [int]($srcImg.Height * $scale)
    $drawX = $imgBoxX + [int](($imgBoxW - $drawW) / 2)
    $drawY = $imgBoxY + [int](($imgBoxH - $drawH) / 2)
    $g.DrawImage($srcImg, $drawX, $drawY, $drawW, $drawH)
    $srcImg.Dispose()

    # Text column on the right
    $tx = $cx + 168
    # Badge
    $bBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(40, $p.Color.R, $p.Color.G, $p.Color.B))
    $bPen = New-Object System.Drawing.Pen($p.Color, 1)
    Draw-RoundedRectangle $g $bBg $bPen $tx ($cy + 24) 136 26 8
    $bBg.Dispose(); $bPen.Dispose()
    $bBrush = New-Object System.Drawing.SolidBrush($p.Color)
    $g.DrawString($p.Badge, $fontBadge, $bBrush, ($tx + 12), ($cy + 28))
    $bBrush.Dispose()

    # Product Name
    $g.DrawString($p.Name, $fontPName, $brushWhite, $tx, ($cy + 66))
    # Size
    $g.DrawString($p.Size, $fontPSize, $brushCyan, $tx, ($cy + 102))
    # Subtitle
    $subRect = New-Object System.Drawing.RectangleF($tx, ($cy + 132), 270, 50)
    $g.DrawString($p.Sub, $fontPSub, $brushGray, $subRect)
    # Price
    $g.DrawString($p.Price, $fontPPrice, $brushEmerald, $tx, ($cy + 198))
}

$fontPName.Dispose(); $fontPSize.Dispose(); $fontPSub.Dispose(); $fontPPrice.Dispose(); $fontBadge.Dispose()

# 5. Bottom CTA Bar
$btnBg = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    (New-Object System.Drawing.PointF(72, 895)),
    (New-Object System.Drawing.PointF(420, 955)),
    [System.Drawing.Color]::FromArgb(255, 6, 182, 212),
    [System.Drawing.Color]::FromArgb(255, 37, 99, 235)
)
Draw-RoundedRectangle $g $btnBg $null 72 895 340 58 14
$btnBg.Dispose()

$fontBtn = New-Object System.Drawing.Font("Segoe UI Black", 16, [System.Drawing.FontStyle]::Bold)
$g.DrawString("Shop at nxtcanada.ca", $fontBtn, $brushWhite, 108, 908)
$fontBtn.Dispose()

$fontBottom = New-Object System.Drawing.Font("Segoe UI", 13.5, [System.Drawing.FontStyle]::Bold)
$brushGold = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 251, 191, 36))
$g.DrawString("Free Tracked Xpresspost `$300+  |  Prices in CAD", $fontBottom, $brushGold, 440, 912)
$fontBottom.Dispose(); $brushGold.Dispose()

# 6. Compliance footer
$fontComp = New-Object System.Drawing.Font("Segoe UI", 10, [System.Drawing.FontStyle]::Regular)
$g.DrawString("For laboratory research use only.", $fontComp, $brushMuted, 72, 985)
$fontComp.Dispose()

$brushCyan.Dispose(); $brushWhite.Dispose(); $brushEmerald.Dispose(); $brushGray.Dispose(); $brushMuted.Dispose()

# Save JPEG
$encoderParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
$encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, 96L)
$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }

$bmp.Save($destPath, $jpegCodec, $encoderParams)
$g.Dispose()
$bmp.Dispose()
Write-Output "Successfully generated: $destPath"
