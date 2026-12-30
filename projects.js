// Yeni proje eklemek için listeye yeni bir obje ekle.
//   videos:   sekme adı -> YouTube linki ya da dosya yolu (assets/...)
//   explorer: Roblox Explorer ağacı. Her seviye 2 boşluk, sonda ":tür".
//             Türler: folder, module, script, localscript, modulescript, part,
//             frame, sound, image, style. Devre dışı öğeler için türe "-disabled" ekle.
const projects = [
  {
    id: 'atlas',
    title: 'Atlas',
    description: 'A Luau networking project for Roblox, using ByteNetMax and rbx-cryptography.',
    icon: 'assets/atlas-icon.webp',
    color: '#4c8dff',
    videos: {
      Showcase: 'https://youtu.be/hN55lVH5zWA',
      Usage: 'https://youtu.be/LyXPd05kEqk'
    },
    explorer: `
Atlas:folder
  Common:folder
    Packet:module
  Packages:folder
    _Index:folder
      daily3014/rbx-cryptography@5.0.0:folder
        cryptography:module
          Encryption:module
          Hashing:module
          Lazy:module
          Utilities:module
          Verification:module
      elitriare/bytenet-max@0.2.7:folder
        ByteNetMax:module
          dataTypes:folder
          namespaces:folder
          packets:folder
          process:folder
          queries:folder
          replicated:folder
          types:module
    ByteNetMax:module
    cryptography:module
  Net:module`
  },
  {
    id: 'gui',
    title: 'Responsive GUI',
    description: 'A Roblox interface that adapts across devices, with settings, shop and notification frames.',
    icon: 'assets/gui-icon.webp',
    color: '#dce8ff',
    videos: {
      Showcase: 'https://youtu.be/_QppaBKcTCo'
    },
    explorer: `
UI:frame
  Padding:style
  Buttons:script
    Click:sound
    Close:sound
    Hover:sound
    Open:sound
  BlurEffect:frame
  Frames:frame
    InfoFrame:frame
    Settings:frame
      Corner:style
      Ratio:style
      Scale:style
      Shadow:style
      Size:style
      Main:script
        ButtonExample:frame
        Category_nul:frame
        Notification:frame
        SliderExample:frame
        ToggleExample:frame
      Notifications:frame
      Scroll:frame
      SearchBar:frame
      Topbar:frame
      Blur:style
    Shop:frame
  LeftButtons:frame
    List:style
    Size:style
    Settings:frame
      Ratio:style
      Trigger:script
      IconImage:image
    Shop:frame
      Ratio:style
      Trigger:script
      IconImage:image
  Tile:image
  Hover:script`
  },
  {
    id: 'video-player',
    title: 'Video Player',
    description: '720p 25 FPS Video Player in Roblox using AudioStreamWriter and EditableImage.',
    icon: 'assets/video-player-icon.webp',
    color: '#dce8ff',
    videos: {
      Showcase: 'assets/My%20video.webm'
    },
    explorer: `
Player:folder
  PhotoPlayer:localscript-disabled
  StreamPlayer:localscript-disabled
    Worker:localscript-disabled
  VideoController:localscript
  ScreenMode:modulescript
  VideoCache:modulescript
  VideoPart:part
VideoServer:script`
  }
];
