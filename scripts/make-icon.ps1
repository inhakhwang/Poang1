# 앱 아이콘(app.ico) 생성: 파란 둥근 사각형 + 흰색 "세금" 글자
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$out  = Join-Path $root "app.ico"
$size = 256

$bmp = New-Object System.Drawing.Bitmap $size, $size
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAlias
$g.Clear([System.Drawing.Color]::Transparent)

# 둥근 사각형 경로
$m = 12
$d = 64  # 모서리 지름
$rect = New-Object System.Drawing.Rectangle $m, $m, ($size - 2*$m), ($size - 2*$m)
$path = New-Object System.Drawing.Drawing2D.GraphicsPath
$path.AddArc($rect.X, $rect.Y, $d, $d, 180, 90)
$path.AddArc($rect.Right - $d, $rect.Y, $d, $d, 270, 90)
$path.AddArc($rect.Right - $d, $rect.Bottom - $d, $d, $d, 0, 90)
$path.AddArc($rect.X, $rect.Bottom - $d, $d, $d, 90, 90)
$path.CloseFigure()

$brush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(29, 78, 216))
$g.FillPath($brush, $path)

# 흰색 "세금" 글자
$font = New-Object System.Drawing.Font("Malgun Gothic", 92, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$sf = New-Object System.Drawing.StringFormat
$sf.Alignment = [System.Drawing.StringAlignment]::Center
$sf.LineAlignment = [System.Drawing.StringAlignment]::Center
$textRect = New-Object System.Drawing.RectangleF 0, 0, $size, $size
$g.DrawString("세금", $font, [System.Drawing.Brushes]::White, $textRect, $sf)
$g.Dispose()

# PNG 인코딩 후 ICO 컨테이너로 감싸기 (Windows Vista+ 는 PNG 내장 ICO 지원)
$ms = New-Object System.IO.MemoryStream
$bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
$png = $ms.ToArray()

$ico = New-Object System.IO.MemoryStream
$bw = New-Object System.IO.BinaryWriter($ico)
$bw.Write([uint16]0)            # reserved
$bw.Write([uint16]1)            # type = icon
$bw.Write([uint16]1)            # 이미지 개수
$bw.Write([byte]0)              # width 0 = 256
$bw.Write([byte]0)              # height 0 = 256
$bw.Write([byte]0)              # 색상 수
$bw.Write([byte]0)              # reserved
$bw.Write([uint16]1)            # color planes
$bw.Write([uint16]32)           # bits per pixel
$bw.Write([uint32]$png.Length)  # 이미지 바이트 수
$bw.Write([uint32]22)           # 이미지 시작 위치
$bw.Write($png)
$bw.Flush()
[System.IO.File]::WriteAllBytes($out, $ico.ToArray())
Write-Host "아이콘 생성 완료: $out"
