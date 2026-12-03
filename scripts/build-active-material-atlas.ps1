param(
    [string]$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$manifestPath = Join-Path $ProjectRoot 'art/building-materials/active-materials.json'
$manifest = Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
$sourcePaths = @{
    homes = Join-Path $ProjectRoot 'art/building-references/homes-civic.png'
    freight = Join-Path $ProjectRoot 'art/building-references/market-freight.png'
}
$images = @{}
$atlas = $null
$graphics = $null
try {
    foreach ($name in $sourcePaths.Keys) {
        $images[$name] = [System.Drawing.Bitmap]::FromFile($sourcePaths[$name])
    }
    $atlas = [System.Drawing.Bitmap]::new(
        [int]$manifest.width,
        [int]$manifest.height,
        [System.Drawing.Imaging.PixelFormat]::Format32bppArgb
    )
    $graphics = [System.Drawing.Graphics]::FromImage($atlas)
    $graphics.Clear([System.Drawing.Color]::Transparent)
    $graphics.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceCopy
    foreach ($swatch in $manifest.swatches) {
        $source = $images[[string]$swatch.source]
        if ($null -eq $source) { throw "Unknown material source: $($swatch.source)" }
        $x, $y, $width, $height = [int[]]$swatch.crop
        $atlasX, $atlasY = [int[]]$swatch.atlas
        # Keep two original neighbour pixels around each crop for identical edge interpolation.
        $rect = [System.Drawing.Rectangle]::new($x - 2, $y - 2, $width + 4, $height + 4)
        $tile = $source.Clone($rect, $source.PixelFormat)
        try {
            $graphics.DrawImageUnscaled($tile, $atlasX - 2, $atlasY - 2)
        } finally {
            $tile.Dispose()
        }
        for ($row = -2; $row -lt $height + 2; $row++) {
            for ($column = -2; $column -lt $width + 2; $column++) {
                if ($source.GetPixel($x + $column, $y + $row).ToArgb() -ne
                    $atlas.GetPixel($atlasX + $column, $atlasY + $row).ToArgb()) {
                    throw "Pixel mismatch in $($swatch.name) at $column,$row"
                }
            }
        }
    }
    $output = Join-Path $ProjectRoot 'art/building-materials/active-materials.png'
    $atlas.Save($output, [System.Drawing.Imaging.ImageFormat]::Png)
    Write-Output "Wrote $output ($((Get-Item -LiteralPath $output).Length) bytes); all ten crops matched their original pixels."
} finally {
    if ($null -ne $graphics) { $graphics.Dispose() }
    if ($null -ne $atlas) { $atlas.Dispose() }
    foreach ($image in $images.Values) { $image.Dispose() }
}
