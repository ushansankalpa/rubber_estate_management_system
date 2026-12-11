param(
  [string]$SourceImage = "public\pwa-512x512.png"
)

Add-Type -AssemblyName System.Drawing

$srcPath = (Resolve-Path $SourceImage).Path
$srcImg = [System.Drawing.Image]::FromFile($srcPath)

function Save-ResizedPng {
  param(
    [string]$OutPath,
    [int]$Size,
    [bool]$Rounded = $false
  )
  $dir = Split-Path -Parent $OutPath
  if (!(Test-Path $dir)) {
    New-Item -ItemType Directory -Path $dir -Force | Out-Null
  }

  $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

  if ($Rounded) {
    $g.Clear([System.Drawing.Color]::Transparent)
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $r = [int]($Size * 0.22)
    $d = $r * 2
    $path.AddArc(0, 0, $d, $d, 180, 90)
    $path.AddArc($Size - $d, 0, $d, $d, 270, 90)
    $path.AddArc($Size - $d, $Size - $d, $d, $d, 0, 90)
    $path.AddArc(0, $Size - $d, $d, $d, 90, 90)
    $path.CloseFigure()
    $g.SetClip($path)
  } else {
    $g.Clear([System.Drawing.Color]::Black)
  }

  # Center-crop square from source image
  $minSide = [Math]::Min($srcImg.Width, $srcImg.Height)
  $srcX = [int](($srcImg.Width - $minSide) / 2)
  $srcY = [int](($srcImg.Height - $minSide) / 2)
  $srcRect = New-Object System.Drawing.Rectangle($srcX, $srcY, $minSide, $minSide)
  $destRect = New-Object System.Drawing.Rectangle(0, 0, $Size, $Size)

  $g.DrawImage($srcImg, $destRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()

  $bmp.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

# Web & PWA & iPhone Safari Home Screen Icons
Save-ResizedPng -OutPath "c:\ZUshan\rubber-estate-system\public\favicon.png" -Size 64 -Rounded $true
Save-ResizedPng -OutPath "c:\ZUshan\rubber-estate-system\public\app-logo.png" -Size 256 -Rounded $false
Save-ResizedPng -OutPath "c:\ZUshan\rubber-estate-system\public\apple-touch-icon.png" -Size 180 -Rounded $false
Save-ResizedPng -OutPath "c:\ZUshan\rubber-estate-system\public\pwa-192x192.png" -Size 192 -Rounded $false
Save-ResizedPng -OutPath "c:\ZUshan\rubber-estate-system\public\pwa-512x512.png" -Size 512 -Rounded $false
Save-ResizedPng -OutPath "c:\ZUshan\rubber-estate-system\public\pwa-maskable-512x512.png" -Size 512 -Rounded $false

# Android Native Capacitor Mipmap Icons
$mipmaps = @(
  @{ Folder = "mipmap-mdpi"; Size = 48 },
  @{ Folder = "mipmap-hdpi"; Size = 72 },
  @{ Folder = "mipmap-xhdpi"; Size = 96 },
  @{ Folder = "mipmap-xxhdpi"; Size = 144 },
  @{ Folder = "mipmap-xxxhdpi"; Size = 192 }
)

foreach ($m in $mipmaps) {
  $base = "c:\ZUshan\rubber-estate-system\android\app\src\main\res\$($m.Folder)"
  if (Test-Path $base) {
    Save-ResizedPng -OutPath "$base\ic_launcher.png" -Size $m.Size -Rounded $false
    Save-ResizedPng -OutPath "$base\ic_launcher_round.png" -Size $m.Size -Rounded $true
    Save-ResizedPng -OutPath "$base\ic_launcher_foreground.png" -Size $m.Size -Rounded $false
  }
}

# iOS Native Capacitor 1024x1024 App Store / Xcode Icon
$iosDir = "c:\ZUshan\rubber-estate-system\ios\App\App\Assets.xcassets\AppIcon.appiconset"
if (Test-Path $iosDir) {
  Save-ResizedPng -OutPath "$iosDir\AppIcon-512@2x.png" -Size 1024 -Rounded $false
}

$srcImg.Dispose()
Write-Output "SUCCESS: Generated all app icons from uploaded rubber tree image!"
