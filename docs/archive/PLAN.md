Evet, bu yapı notasyonu bozmadan çok iyi çalışır. Buradaki doğru ayrım şu olmalı:

```text
notation = soy ilişkileri
data map = kişiye bağlı ekstra medya/veri
template = bu verinin nasıl görüneceği
```

PR #4’te lib tarafına `FamilyTreeDataMap`, `dataMap?: FamilyTreeDataMap` ve `FAMILY_TREE_DATA_MAP_STORAGE_KEY = "familytree.data-map.v1"` altyapısını eklemiştik; yani UI artık sadece bu map’i üretip preview’a verecek.  Template tarafında da `{{{data:key}}}` placeholder’ı eklendi; örneğin `{{{data:image}}}` yoksa boş string’e düşüyor.

## 1. Akış

Sağdan bir `Sheet` açalım:

```text
Header:
  Images / Data Map

Toolbar:
  Sync with notation
  Clear inactive?  değil; şimdilik sadece manuel delete
  Count: 12 active / 3 inactive

List:
  @osman1  Osman Gazi      [thumbnail]
  @orhan1  Orhan Gazi      [thumbnail]
  @old_id  Unknown / inactive [gray] [delete]
```

Kullanıcı thumbnail alanına tıklayınca:

```text
1. file picker veya drag-drop
2. crop dialog açılır
3. 4x6 cm oranı sabitlenir
4. client-side resize yapılır
5. data:image/jpeg veya data:image/png olarak dataMap["@id"].image içine yazılır
6. localStorage güncellenir
7. preview otomatik güncellenir
```

Kullandığımız shadcn image cropper template’i `shadcn/ui` + `react-image-crop` üzerine kurulu minimal bir image cropping UI olarak tanımlanıyor; crop alanı, aspect ratio ve image manipulation için uygun bir başlangıç noktası. ([shadcn.io][1])

## 2. Boyut hesabı

4x6 cm, 96 DPI:

```text
1 inch = 2.54 cm

width  = 4 / 2.54 * 96 = 151 px
height = 6 / 2.54 * 96 = 227 px
```

Net hedef:

```ts
const PORTRAIT_WIDTH_PX = 151;
const PORTRAIT_HEIGHT_PX = 227;
const PORTRAIT_ASPECT = 4 / 6;
```

Crop aspect ratio `4 / 6` olacak. Çıktı canvas’a `151x227` olarak basılacak. Sonra:

```ts
canvas.toDataURL("image/jpeg", 0.9)
```

ile:

```json
{
  "@osman1": {
    "image": "data:image/jpeg;base64,..."
  }
}
```

olarak saklanacak.

URL girerse URL kullanırız; upload/crop yapılırsa `data:image` üretiriz. Otomatik URL → data image dönüşümü yapmayız.

## 3. LocalStorage modeli

Tek key altında sample bazlı tutalım:

```ts
const FAMILY_TREE_DATA_MAP_STORAGE_KEY = "familytree.data-map.v1";

type StoredFamilyTreeDataMaps = {
  [scopeId: string]: FamilyTreeDataMap;
};
```

Örnek:

```json
{
  "custom": {
    "@ahmet1945": {
      "image": "data:image/jpeg;base64,..."
    }
  },
  "ottoman": {
    "@osman1": {
      "image": "data:image/jpeg;base64,..."
    }
  }
}
```

Mevcut editor zaten `activeSample`, `familytree.activeSample`, `familytree.source` ve `familytree.custom.source` gibi state/localStorage ayrımına sahip.   Bu yüzden data map’i de `activeSample` scope’una göre ayırmak doğru olur.

Preview’a gönderirken:

```tsx
<FamilyTreePreview
  source={source}
  visualConfig={visualConfig}
  templateSvg={templateSvg}
  dataMap={activeDataMap}
/>
```

Şu an preview yalnızca `source`, `visualConfig`, `templateSvg` alıyor; buna `dataMap` prop’u eklenmeli.

## 4. Sync mantığı

Notation’dan kişi listesi parse edilerek çıkarılır. Burada temel anahtar `@id`.

Önemli kural:

```text
Notation’dan silinen kişinin datası silinmez.
Sadece inactive görünür.
```

Bu sayede kullanıcı yanlışlıkla bir satır silip geri eklediğinde görseller kaybolmaz.

### Merge davranışı

Her source değişiminde veya kullanıcı “Sync” dediğinde:

```ts
activeIds = parse result persons.map(person => `@${person.id}`)
storedIds = Object.keys(dataMap)

for each active person:
  if dataMap["@id"] yoksa:
    dataMap["@id"] = {}

inactive = storedIds not in activeIds
```

Liste sırası:

```text
1. active kişiler, notasyondaki sırayla
2. inactive kişiler, en altta gri
```

Inactive row:

```text
@old_id  inactive  [thumbnail] [Delete]
```

Delete sadece data map’ten siler, notasyona dokunmaz.

## 5. UI component yapısı

Önerilen dosyalar:

```text
src/components/
  family-tree-data-sheet.tsx
  family-tree-image-crop-dialog.tsx
  family-tree-data-map-list.tsx
  family-tree-image-dropzone.tsx
```

İlk iterasyonda minimum:

```text
family-tree-data-sheet.tsx
family-tree-image-crop-dialog.tsx
```

Yeterli olur.

Header’a bir buton:

```text
Images
```

Sağdan açılan sheet:

```tsx
<Sheet>
  <SheetTrigger asChild>
    <Button variant="outline" size="sm">Images</Button>
  </SheetTrigger>
  <SheetContent side="right" className="w-[420px] sm:w-[560px]">
    ...
  </SheetContent>
</Sheet>
```

## 6. Data row modeli

UI için derived model:

```ts
type PersonDataRow = {
  refId: string;          // "@osman1"
  personId: string;       // "osman1"
  displayName: string;
  active: boolean;
  data: Record<string, string>;
};
```

Active row:

```text
[thumbnail] Osman Gazi
            @osman1
            Change image
```

Inactive row:

```text
[thumbnail] @removed_person
            inactive
            Delete
```

Inactive row gri:

```tsx
className={active ? "" : "opacity-50 grayscale"}
```

## 7. Thumbnail davranışı

Thumbnail alanı:

```text
boşsa:
  dashed border + "Add image"

varsa:
  image preview

inactive ise:
  grayscale/opacity
```

Tıklama:

```text
file picker aç
veya drag-drop kabul et
```

Destek:

```text
image/png
image/jpeg
image/webp
```

SVG yükleme ilk etapta kabul etmeyelim; crop canvas tarafında raster görsel daha güvenli.

## 8. Crop dialog

Dialog içinde:

```text
- seçilen görsel
- sabit aspect ratio 4:6
- crop alanı
- Cancel
- Save image
```

Save’de:

```ts
const dataUrl = cropAndResizeImage({
  image,
  crop,
  width: 151,
  height: 227,
  mimeType: "image/jpeg",
  quality: 0.9
});

setDataMap(prev => ({
  ...prev,
  [refId]: {
    ...prev[refId],
    image: dataUrl
  }
}));
```

Burada sadece `image` yazıyoruz. İleride `info`, `seal`, `coatOfArms` gibi alanlar aynı form yapısına eklenebilir.

## 9. Data map temizleme kuralları

Silme butonu sadece inactive row’da görünür demeyelim; active row’da da “Remove image” olabilir.

Fark:

```text
Active row:
  Remove image = sadece image key silinir, kişi kalır.

Inactive row:
  Delete = dataMap["@old_id"] tamamen silinir.
```

Bu daha güvenli.

## 10. Template beklentisi

Fotoğrafların görünmesi için seçili kart template’inde şu alan olmalı:

```svg
<image
  href="{{{data:image}}}"
  x="..."
  y="..."
  width="..."
  height="..."
  preserveAspectRatio="xMidYMid slice"
/>
```

Template yoksa data map localStorage’da dursa bile default card görseli göstermeyecek. Bu doğru; render davranışını template belirlemeli.

## 11. Antigravity prompt

```text
Implement the first UI iteration for image data map editing.

Repo:
https://github.com/gokerDEV/familytree

Context:
The library now supports `FamilyTreeDataMap`, `dataMap?: FamilyTreeDataMap`, `FAMILY_TREE_DATA_MAP_STORAGE_KEY`, and card template placeholders like `{{{data:image}}}`.

Goal:
Create a right-side Sheet where users can manage person images based on the current notation’s explicit `@id` person list.

Do not change parser notation.
Do not change the core data map type.
Do not auto-convert external URLs to data images.
If user uploads/crops an image, store it as `data:image/...`.
If user manually provides a URL later, keep it as URL.
This iteration only supports image upload/crop/edit, no general key-value editor yet.

Requirements:

1. Add data map state to `FamilyTreeEditor`.
   - Read from localStorage key `FAMILY_TREE_DATA_MAP_STORAGE_KEY`.
   - Store data scoped by active sample:
     type StoredFamilyTreeDataMaps = Record<string, FamilyTreeDataMap>
   - Current scope id is `activeSample`.
   - Use `custom` for custom editor content.

2. Pass active data map into `FamilyTreePreview`.
   - Add `dataMap?: FamilyTreeDataMap` prop.
   - Pass it to `parseAndRenderFamilyTreeSvg`.

3. Build person rows from current notation.
   - Use `parseFamilyTree(source)` to get current persons.
   - Generate refId as `@${person.id}`.
   - Active rows follow notation order.
   - Existing data map entries not present in notation must remain in storage and be displayed as inactive rows at the bottom.
   - Inactive rows must be gray/desaturated.
   - Do not delete data automatically when notation changes.

4. Add a right-side Sheet opened from the header.
   - Button label: `Images`
   - Sheet side: right
   - Title: `Person Images`
   - Toolbar:
     - `Sync with notation`
   - List:
     - thumbnail area on the left
     - display name and `@id`
     - inactive badge if missing from notation
     - delete button for inactive data rows
     - remove image button for active rows when image exists

5. Thumbnail interaction.
   - Empty thumbnail shows an add/drop area.
   - Click opens file picker.
   - Drag/drop image file is supported.
   - Existing image shows preview.
   - Inactive rows display thumbnail with grayscale/opacity.

6. Crop dialog.
   - Use shadcn/ui composition.
   - Use a cropper based on `react-image-crop` or the referenced shadcn image cropper template approach.
   - Fixed aspect ratio: 4 / 6.
   - Output size:
     width = 151 px
     height = 227 px
     because 4x6 cm at 96 DPI.
   - On save, write:
     dataMap[refId].image = canvas.toDataURL("image/jpeg", 0.9)
   - Do not resize on server.
   - Do not upload anywhere.
   - All processing is client-side.

7. LocalStorage behavior.
   - Save immediately on data map change.
   - Never delete entries automatically.
   - `Sync with notation` only adds missing active persons and recalculates active/inactive UI state.
   - Delete button removes only the selected inactive data map entry.
   - Remove image button removes only `image` from that person’s data object.

8. Keep shadcn generated files untouched.
   - Add missing shadcn components with bunx only if needed.
   - Use composition.

9. Validation.
   - Load Ottoman sample.
   - Open Images sheet.
   - Person list appears in notation order.
   - Upload/crop image for `@osman1`.
   - Data is saved to localStorage.
   - Preview receives `dataMap`.
   - If template contains `<image href="{{{data:image}}}" />`, image appears.
   - Remove `@osman1` line from notation.
   - Image row becomes inactive and gray, but remains in localStorage.
   - Re-add `@osman1`; image becomes active again.
   - Run `bun run lint` and `bun run build`.
```

Bu iterasyonda genel “data map editor” açmayalım; sadece `image` alanını yönetelim. Böylece UI basit kalır, ama ileride aynı listeye `info`, `seal`, `coatOfArms` gibi alanları eklemek kolay olur.

[1]: https://www.shadcn.io/template/sujjeee-shadcn-image-cropper "Shadcn Image Cropper — Free Nextjs Template"
