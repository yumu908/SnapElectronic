Add-Type -AssemblyName System.Drawing
$srcPath = "d:\CSharp\SnapElectronic\icons\icon-128x128.png"
$destPath = "d:\CSharp\SnapElectronic\icons\icon-256x256.png"

if (Test-Path $srcPath) {
    $img = [System.Drawing.Image]::FromFile($srcPath)
    $bmp = New-Object System.Drawing.Bitmap(256, 256)
    $graphics = [System.Drawing.Graphics]::FromImage($bmp)
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.DrawImage($img, 0, 0, 256, 256)
    $bmp.Save($destPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $graphics.Dispose()
    $bmp.Dispose()
    $img.Dispose()
    Write-Host "Generated 256x256 icon at: $destPath"
}
