import { escapeHtml } from './authNav.js';

export const ICON_CATEGORIES = [
  'الكل',
  'تواصل اجتماعي',
  'ألعاب ومنصات',
  'ذكاء اصطناعي',
  'برمجة وتطوير',
  'دعم مادي ومتاجر',
  'تصميم ومحتوى',
  'إنتاجية وأدوات',
];

export const BIO_ICONS_CATALOG = [
  // تواصل اجتماعي
  { slug: 'discord', name: 'Discord', ar: 'ديسكورد محادثة سيرفر', category: 'تواصل اجتماعي', color: '#5865F2' },
  { slug: 'x', name: 'X (Twitter)', ar: 'إكس تويتر تغريدات', category: 'تواصل اجتماعي', color: '#FFFFFF' },
  { slug: 'instagram', name: 'Instagram', ar: 'إنستغرام انستقرام صور', category: 'تواصل اجتماعي', color: '#E4405F' },
  { slug: 'tiktok', name: 'TikTok', ar: 'تيك توك فيديو قصير', category: 'تواصل اجتماعي', color: '#FFFFFF' },
  { slug: 'youtube', name: 'YouTube', ar: 'يوتيوب قناة فيديو', category: 'تواصل اجتماعي', color: '#FF0000' },
  { slug: 'twitch', name: 'Twitch', ar: 'تويتش بث مباشر', category: 'تواصل اجتماعي', color: '#9146FF' },
  { slug: 'kick', name: 'Kick', ar: 'كيك بث مباشر', category: 'تواصل اجتماعي', color: '#53FC18' },
  { slug: 'telegram', name: 'Telegram', ar: 'تيليجرام تلغرام قناة', category: 'تواصل اجتماعي', color: '#26A5E4' },
  { slug: 'whatsapp', name: 'WhatsApp', ar: 'واتساب مراسلة', category: 'تواصل اجتماعي', color: '#25D366' },
  { slug: 'snapchat', name: 'Snapchat', ar: 'سناب شات', category: 'تواصل اجتماعي', color: '#FFFC00' },
  { slug: 'reddit', name: 'Reddit', ar: 'ريديت منتدى', category: 'تواصل اجتماعي', color: '#FF4500' },
  { slug: 'facebook', name: 'Facebook', ar: 'فيسبوك', category: 'تواصل اجتماعي', color: '#0866FF' },
  { slug: 'threads', name: 'Threads', ar: 'ثريدز', category: 'تواصل اجتماعي', color: '#FFFFFF' },
  { slug: 'bluesky', name: 'Bluesky', ar: 'بلوسكاي', category: 'تواصل اجتماعي', color: '#0285FF' },
  { slug: 'mastodon', name: 'Mastodon', ar: 'ماستودون', category: 'تواصل اجتماعي', color: '#6364FF' },
  { slug: 'pinterest', name: 'Pinterest', ar: 'بنترست صور', category: 'تواصل اجتماعي', color: '#BD081C' },
  { slug: 'tumblr', name: 'Tumblr', ar: 'تمبلر', category: 'تواصل اجتماعي', color: '#36465D' },
  { slug: 'vk', name: 'VK', ar: 'في كي', category: 'تواصل اجتماعي', color: '#0077FF' },
  { slug: 'wechat', name: 'WeChat', ar: 'وي شات', category: 'تواصل اجتماعي', color: '#07C160' },
  { slug: 'line', name: 'LINE', ar: 'لاين', category: 'تواصل اجتماعي', color: '#00C300' },
  { slug: 'signal', name: 'Signal', ar: 'سيجنال مراسلة', category: 'تواصل اجتماعي', color: '#3A76F0' },
  { slug: 'matrix', name: 'Matrix', ar: 'ماتريكس', category: 'تواصل اجتماعي', color: '#FFFFFF' },
  { slug: 'slack', name: 'Slack', ar: 'سلاك', category: 'تواصل اجتماعي', color: '#4A154B' },
  { slug: 'microsoftteams', name: 'Microsoft Teams', ar: 'تيمز مايكروسوفت', category: 'تواصل اجتماعي', color: '#6264A7' },
  { slug: 'zoom', name: 'Zoom', ar: 'زوم اجتماعات', category: 'تواصل اجتماعي', color: '#0B5CFF' },
  { slug: 'skype', name: 'Skype', ar: 'سكايب', category: 'تواصل اجتماعي', color: '#00AFF0' },
  { slug: 'viber', name: 'Viber', ar: 'فايبر', category: 'تواصل اجتماعي', color: '#7360F2' },
  { slug: 'kakaotalk', name: 'KakaoTalk', ar: 'كاكاو توك', category: 'تواصل اجتماعي', color: '#FFCD00' },
  { slug: 'quora', name: 'Quora', ar: 'كورا أسئلة', category: 'تواصل اجتماعي', color: '#B92B27' },
  { slug: 'medium', name: 'Medium', ar: 'ميديوم مقالات', category: 'تواصل اجتماعي', color: '#FFFFFF' },
  { slug: 'substack', name: 'Substack', ar: 'سبستاك نشرة', category: 'تواصل اجتماعي', color: '#FF6719' },
  { slug: 'devdotto', name: 'DEV Community', ar: 'ديف تو مجتمع', category: 'تواصل اجتماعي', color: '#FFFFFF' },
  { slug: 'hashnode', name: 'Hashnode', ar: 'هاشنود مدونة', category: 'تواصل اجتماعي', color: '#2962FF' },
  { slug: 'gmail', name: 'Gmail', ar: 'جيميل بريد إلكتروني', category: 'تواصل اجتماعي', color: '#EA4335' },
  { slug: 'protonmail', name: 'Proton Mail', ar: 'بروتون ميل بريد', category: 'تواصل اجتماعي', color: '#6D4AFF' },
  { slug: 'messenger', name: 'Messenger', ar: 'ماسنجر', category: 'تواصل اجتماعي', color: '#00B2FF' },
  { slug: 'guilded', name: 'Guilded', ar: 'غيلدد مجتمع', category: 'تواصل اجتماعي', color: '#F5C400' },
  { slug: 'revolt', name: 'Revolt', ar: 'ريفولت محادثة', category: 'تواصل اجتماعي', color: '#FF4654' },
  { slug: 'teamspeak', name: 'TeamSpeak', ar: 'تيم سبيك صوت', category: 'تواصل اجتماعي', color: '#2580C3' },

  // ألعاب ومنصات
  { slug: 'steam', name: 'Steam', ar: 'ستيم ألعاب متجر', category: 'ألعاب ومنصات', color: '#FFFFFF' },
  { slug: 'steamdb', name: 'SteamDB', ar: 'ستيم دي بي', category: 'ألعاب ومنصات', color: '#FFFFFF' },
  { slug: 'playstation', name: 'PlayStation', ar: 'بلايستيشن سوني', category: 'ألعاب ومنصات', color: '#0070D1' },
  { slug: 'xbox', name: 'Xbox', ar: 'إكس بوكس مايكروسوفت', category: 'ألعاب ومنصات', color: '#107C10' },
  { slug: 'nintendoswitch', name: 'Nintendo Switch', ar: 'نينتندو سويتش', category: 'ألعاب ومنصات', color: '#E60012' },
  { slug: 'epicgames', name: 'Epic Games', ar: 'إيبك قيمز متجر', category: 'ألعاب ومنصات', color: '#FFFFFF' },
  { slug: 'gogdotcom', name: 'GOG.com', ar: 'جوج ألعاب', category: 'ألعاب ومنصات', color: '#86328A' },
  { slug: 'ea', name: 'EA', ar: 'إي إيه ألعاب', category: 'ألعاب ومنصات', color: '#FFFFFF' },
  { slug: 'ubisoft', name: 'Ubisoft', ar: 'يوبيسوفت', category: 'ألعاب ومنصات', color: '#FFFFFF' },
  { slug: 'rockstargames', name: 'Rockstar Games', ar: 'روكستار قيمز', category: 'ألعاب ومنصات', color: '#FCAF17' },
  { slug: 'battledotnet', name: 'Battle.net', ar: 'باتل نت بليزارد', category: 'ألعاب ومنصات', color: '#00AEFF' },
  { slug: 'riotgames', name: 'Riot Games', ar: 'رايوت قيمز', category: 'ألعاب ومنصات', color: '#D32936' },
  { slug: 'leagueoflegends', name: 'League of Legends', ar: 'ليغ أوف ليجندز', category: 'ألعاب ومنصات', color: '#C89B3C' },
  { slug: 'valorant', name: 'Valorant', ar: 'فالورانت', category: 'ألعاب ومنصات', color: '#FA4454' },
  { slug: 'counterstrike', name: 'Counter-Strike', ar: 'كاونتر سترايك', category: 'ألعاب ومنصات', color: '#F79A1D' },
  { slug: 'dota2', name: 'Dota 2', ar: 'دوتا 2', category: 'ألعاب ومنصات', color: '#F44336' },
  { slug: 'itchdotio', name: 'Itch.io', ar: 'إيتش ألعاب مستقلة', category: 'ألعاب ومنصات', color: '#FA5C5C' },
  { slug: 'modrinth', name: 'Modrinth', ar: 'مودرينث مودات ماينكرافت', category: 'ألعاب ومنصات', color: '#00AF5C' },
  { slug: 'curseforge', name: 'CurseForge', ar: 'كيرس فورج مودات', category: 'ألعاب ومنصات', color: '#F16436' },
  { slug: 'nexusmods', name: 'Nexus Mods', ar: 'نيكسس مودز تعديلات تعريب', category: 'ألعاب ومنصات', color: '#DA8E35' },
  { slug: 'gamebanana', name: 'GameBanana', ar: 'قيم بنانا مودات', category: 'ألعاب ومنصات', color: '#FFDF4E' },
  { slug: 'roblox', name: 'Roblox', ar: 'روبلوكس', category: 'ألعاب ومنصات', color: '#FFFFFF' },
  { slug: 'minecraft', name: 'Minecraft', ar: 'ماينكرافت', category: 'ألعاب ومنصات', color: '#62B47A' },
  { slug: 'fortnite', name: 'Fortnite', ar: 'فورتنايت', category: 'ألعاب ومنصات', color: '#FFFFFF' },
  { slug: 'genshinimpact', name: 'Genshin Impact', ar: 'قينشن إمباكت', category: 'ألعاب ومنصات', color: '#FFFFFF' },
  { slug: 'pubg', name: 'PUBG', ar: 'ببجي', category: 'ألعاب ومنصات', color: '#F2A900' },
  { slug: 'apexlegends', name: 'Apex Legends', ar: 'أبيكس ليجندز', category: 'ألعاب ومنصات', color: '#DA292A' },
  { slug: 'overwatch', name: 'Overwatch', ar: 'أوفرواتش', category: 'ألعاب ومنصات', color: '#FA9C1E' },
  { slug: 'osu', name: 'osu!', ar: 'أوسو', category: 'ألعاب ومنصات', color: '#FF66AA' },
  { slug: 'chessdotcom', name: 'Chess.com', ar: 'شطرنج', category: 'ألعاب ومنصات', color: '#81B64C' },
  { slug: 'lichess', name: 'Lichess', ar: 'ليتشيس شطرنج', category: 'ألعاب ومنصات', color: '#FFFFFF' },
  { slug: 'retroarch', name: 'RetroArch', ar: 'ريتروآرك محاكي', category: 'ألعاب ومنصات', color: '#FFFFFF' },
  { slug: 'dolphin', name: 'Dolphin Emulator', ar: 'دولفين محاكي', category: 'ألعاب ومنصات', color: '#39B5FF' },
  { slug: 'pcsx2', name: 'PCSX2', ar: 'محاكي بلايستيشن 2', category: 'ألعاب ومنصات', color: '#3B82F6' },
  { slug: 'rpcs3', name: 'RPCS3', ar: 'محاكي بلايستيشن 3', category: 'ألعاب ومنصات', color: '#7835FF' },
  { slug: 'protondb', name: 'ProtonDB', ar: 'بروتون دي بي لينكس', category: 'ألعاب ومنصات', color: '#FFFFFF' },
  { slug: 'lutris', name: 'Lutris', ar: 'لوتريس ألعاب لينكس', category: 'ألعاب ومنصات', color: '#FF9900' },
  { slug: 'heroicgameslauncher', name: 'Heroic Launcher', ar: 'هيرويك لانشر', category: 'ألعاب ومنصات', color: '#00D1FF' },
  { slug: 'speedruncom', name: 'Speedrun.com', ar: 'سبيد رن', category: 'ألعاب ومنصات', color: '#FFD700' },
  { slug: 'backloggd', name: 'Backloggd', ar: 'باكلوغد قائمة ألعاب', category: 'ألعاب ومنصات', color: '#EA377A' },
  { slug: 'igdb', name: 'IGDB', ar: 'قاعدة بيانات ألعاب', category: 'ألعاب ومنصات', color: '#9147FF' },
  { slug: 'humblebundle', name: 'Humble Bundle', ar: 'هامبل بندل', category: 'ألعاب ومنصات', color: '#CC2929' },
  { slug: 'nvidia', name: 'NVIDIA GeForce', ar: 'إنفيديا كرت شاشة', category: 'ألعاب ومنصات', color: '#76B900' },
  { slug: 'amd', name: 'AMD Radeon', ar: 'إيه إم دي', category: 'ألعاب ومنصات', color: '#ED1C24' },
  { slug: 'razer', name: 'Razer', ar: 'ريزر', category: 'ألعاب ومنصات', color: '#44D62C' },
  { slug: 'logitechg', name: 'Logitech G', ar: 'لوجيتيك', category: 'ألعاب ومنصات', color: '#00B8FC' },

  // ذكاء اصطناعي
  { slug: 'openai', name: 'OpenAI / ChatGPT', ar: 'أوبن إيه آي شات جي بي تي ذكاء اصطناعي', category: 'ذكاء اصطناعي', color: '#FFFFFF' },
  { slug: 'googlegemini', name: 'Google Gemini', ar: 'جوجل جيميني ذكاء اصطناعي', category: 'ذكاء اصطناعي', color: '#8E75B2' },
  { slug: 'anthropic', name: 'Anthropic', ar: 'أنثروبيك كلود ذكاء اصطناعي', category: 'ذكاء اصطناعي', color: '#FFFFFF' },
  { slug: 'claude', name: 'Claude', ar: 'كلود ذكاء اصطناعي', category: 'ذكاء اصطناعي', color: '#D97757' },
  { slug: 'huggingface', name: 'Hugging Face', ar: 'هاقينق فيس نماذج ذكاء', category: 'ذكاء اصطناعي', color: '#FFD21E' },
  { slug: 'perplexity', name: 'Perplexity', ar: 'بيربلكسيتي بحث ذكي', category: 'ذكاء اصطناعي', color: '#1FB8CD' },
  { slug: 'ollama', name: 'Ollama', ar: 'أولاما نماذج محلية', category: 'ذكاء اصطناعي', color: '#FFFFFF' },
  { slug: 'mistral', name: 'Mistral AI', ar: 'ميسترال ذكاء اصطناعي', category: 'ذكاء اصطناعي', color: '#F7D046' },
  { slug: 'replicate', name: 'Replicate', ar: 'ريبليكيت', category: 'ذكاء اصطناعي', color: '#FFFFFF' },
  { slug: 'kaggle', name: 'Kaggle', ar: 'كاجل بيانات ذكاء', category: 'ذكاء اصطناعي', color: '#20BEFF' },
  { slug: 'weightsandbiases', name: 'Weights & Biases', ar: 'تدريب نماذج', category: 'ذكاء اصطناعي', color: '#FFBE00' },
  { slug: 'pytorch', name: 'PyTorch', ar: 'باي تورش', category: 'ذكاء اصطناعي', color: '#EE4C2C' },
  { slug: 'tensorflow', name: 'TensorFlow', ar: 'تنسرفلو', category: 'ذكاء اصطناعي', color: '#FF6F00' },
  { slug: 'langchain', name: 'LangChain', ar: 'لانغ تشين', category: 'ذكاء اصطناعي', color: '#1C3C3C' },
  { slug: 'elevenlabs', name: 'ElevenLabs', ar: 'إليفن لابز صوت ذكي', category: 'ذكاء اصطناعي', color: '#FFFFFF' },
  { slug: 'civitai', name: 'Civitai', ar: 'سيفيت إيه آي صور', category: 'ذكاء اصطناعي', color: '#38BDF8' },
  { slug: 'poe', name: 'Poe', ar: 'بو شات بوت', category: 'ذكاء اصطناعي', color: '#FFFFFF' },
  { slug: 'characterai', name: 'Character.ai', ar: 'كاراكتر إيه آي شخصيات', category: 'ذكاء اصطناعي', color: '#FFFFFF' },
  { slug: 'janitorai', name: 'JanitorAI', ar: 'جانيتور إيه آي', category: 'ذكاء اصطناعي', color: '#A855F7' },
  { slug: 'chai', name: 'Chai', ar: 'تشاي بوت', category: 'ذكاء اصطناعي', color: '#FFFFFF' },
  { slug: 'cursor', name: 'Cursor', ar: 'كيرسر محرر ذكي', category: 'ذكاء اصطناعي', color: '#FFFFFF' },
  { slug: 'githubcopilot', name: 'GitHub Copilot', ar: 'كوبايلوت برمجة', category: 'ذكاء اصطناعي', color: '#FFFFFF' },
  { slug: 'nvidia', name: 'CUDA / TensorRT', ar: 'كودا تسريع', category: 'ذكاء اصطناعي', color: '#76B900' },
  { slug: 'jupyter', name: 'Jupyter', ar: 'جوبيتر نوتبوك', category: 'ذكاء اصطناعي', color: '#F37626' },
  { slug: 'gradio', name: 'Gradio', ar: 'غراديو واجهات ذكاء', category: 'ذكاء اصطناعي', color: '#F97316' },
  { slug: 'streamlit', name: 'Streamlit', ar: 'ستريم ليت', category: 'ذكاء اصطناعي', color: '#FF4B4B' },

  // برمجة وتطوير
  { slug: 'github', name: 'GitHub', ar: 'جيت هب غيتهاب كود مشاريع', category: 'برمجة وتطوير', color: '#FFFFFF' },
  { slug: 'gitlab', name: 'GitLab', ar: 'جيت لاب', category: 'برمجة وتطوير', color: '#FC6D26' },
  { slug: 'bitbucket', name: 'Bitbucket', ar: 'بيت باكت', category: 'برمجة وتطوير', color: '#0052CC' },
  { slug: 'codeberg', name: 'Codeberg', ar: 'كودبيرغ', category: 'برمجة وتطوير', color: '#2185D0' },
  { slug: 'supabase', name: 'Supabase', ar: 'سوبابيس قاعدة بيانات', category: 'برمجة وتطوير', color: '#3ECF8E' },
  { slug: 'firebase', name: 'Firebase', ar: 'فايربيس', category: 'برمجة وتطوير', color: '#DD2C00' },
  { slug: 'postgresql', name: 'PostgreSQL', ar: 'بوستجرس قاعدة بيانات', category: 'برمجة وتطوير', color: '#4169E1' },
  { slug: 'sqlite', name: 'SQLite', ar: 'إس كيو لايت', category: 'برمجة وتطوير', color: '#003B57' },
  { slug: 'mongodb', name: 'MongoDB', ar: 'مونجو دي بي', category: 'برمجة وتطوير', color: '#47A248' },
  { slug: 'redis', name: 'Redis', ar: 'ريديس', category: 'برمجة وتطوير', color: '#FF4438' },
  { slug: 'rust', name: 'Rust', ar: 'رست لغة برمجة', category: 'برمجة وتطوير', color: '#FFFFFF' },
  { slug: 'python', name: 'Python', ar: 'بايثون لغة برمجة', category: 'برمجة وتطوير', color: '#3776AB' },
  { slug: 'nodedotjs', name: 'Node.js', ar: 'نود جي إس', category: 'برمجة وتطوير', color: '#5FA04E' },
  { slug: 'typescript', name: 'TypeScript', ar: 'تايب سكريبت', category: 'برمجة وتطوير', color: '#3178C6' },
  { slug: 'javascript', name: 'JavaScript', ar: 'جافاسكريبت', category: 'برمجة وتطوير', color: '#F7DF1E' },
  { slug: 'cplusplus', name: 'C++', ar: 'سي بلس بلس هندسة عكسية', category: 'برمجة وتطوير', color: '#00599C' },
  { slug: 'dotnet', name: '.NET / C#', ar: 'دوت نت سي شارب', category: 'برمجة وتطوير', color: '#512BD4' },
  { slug: 'go', name: 'Go', ar: 'جو لانج', category: 'برمجة وتطوير', color: '#00ADD8' },
  { slug: 'webassembly', name: 'WebAssembly', ar: 'ويب أسمبلي', category: 'برمجة وتطوير', color: '#654FF0' },
  { slug: 'linux', name: 'Linux', ar: 'لينكس نظام تشغيل', category: 'برمجة وتطوير', color: '#FCC624' },
  { slug: 'archlinux', name: 'Arch Linux', ar: 'آرش لينكس', category: 'برمجة وتطوير', color: '#1793D1' },
  { slug: 'ubuntu', name: 'Ubuntu', ar: 'أوبونتو', category: 'برمجة وتطوير', color: '#E95420' },
  { slug: 'debian', name: 'Debian', ar: 'ديبيان', category: 'برمجة وتطوير', color: '#A81D33' },
  { slug: 'docker', name: 'Docker', ar: 'دوكر حاويات', category: 'برمجة وتطوير', color: '#2496ED' },
  { slug: 'kubernetes', name: 'Kubernetes', ar: 'كوبرنيتيس', category: 'برمجة وتطوير', color: '#326CE5' },
  { slug: 'react', name: 'React', ar: 'رياكت', category: 'برمجة وتطوير', color: '#61DAFB' },
  { slug: 'vuedotjs', name: 'Vue.js', ar: 'فيو', category: 'برمجة وتطوير', color: '#4FC08D' },
  { slug: 'nextdotjs', name: 'Next.js', ar: 'نكست', category: 'برمجة وتطوير', color: '#FFFFFF' },
  { slug: 'svelte', name: 'Svelte', ar: 'سفيلت', category: 'برمجة وتطوير', color: '#FF3E00' },
  { slug: 'astro', name: 'Astro', ar: 'أسترو', category: 'برمجة وتطوير', color: '#BC52EE' },
  { slug: 'vite', name: 'Vite', ar: 'فيت', category: 'برمجة وتطوير', color: '#646CFF' },
  { slug: 'tailwindcss', name: 'Tailwind CSS', ar: 'تيلويند', category: 'برمجة وتطوير', color: '#06B6D4' },
  { slug: 'godotengine', name: 'Godot Engine', ar: 'جودوت محرك ألعاب', category: 'برمجة وتطوير', color: '#478CBF' },
  { slug: 'unity', name: 'Unity', ar: 'يونيتي محرك ألعاب', category: 'برمجة وتطوير', color: '#FFFFFF' },
  { slug: 'unrealengine', name: 'Unreal Engine', ar: 'أنريل إنجن محرك ألعاب', category: 'برمجة وتطوير', color: '#FFFFFF' },
  { slug: 'vercel', name: 'Vercel', ar: 'فيرسل استضافة', category: 'برمجة وتطوير', color: '#FFFFFF' },
  { slug: 'netlify', name: 'Netlify', ar: 'نتليفاي استضافة', category: 'برمجة وتطوير', color: '#00C7B7' },
  { slug: 'cloudflare', name: 'Cloudflare', ar: 'كلاود فلير', category: 'برمجة وتطوير', color: '#F38020' },
  { slug: 'npm', name: 'npm', ar: 'إن بي إم حزم', category: 'برمجة وتطوير', color: '#CB3837' },
  { slug: 'pypi', name: 'PyPI', ar: 'باي باي حزم', category: 'برمجة وتطوير', color: '#3775A9' },
  { slug: 'crates', name: 'Crates.io', ar: 'كريتس حزم رست', category: 'برمجة وتطوير', color: '#FFC832' },
  { slug: 'stackoverflow', name: 'Stack Overflow', ar: 'ستاك أوفرفلو', category: 'برمجة وتطوير', color: '#F58025' },
  { slug: 'codepen', name: 'CodePen', ar: 'كود بن', category: 'برمجة وتطوير', color: '#FFFFFF' },
  { slug: 'replit', name: 'Replit', ar: 'ريبليت', category: 'برمجة وتطوير', color: '#F26207' },
  { slug: 'postman', name: 'Postman', ar: 'بوستمان واجهات', category: 'برمجة وتطوير', color: '#FF6C37' },
  { slug: 'neovim', name: 'Neovim', ar: 'نيوفيم', category: 'برمجة وتطوير', color: '#57A143' },
  { slug: 'vscodium', name: 'VS Code / VSCodium', ar: 'في إس كود', category: 'برمجة وتطوير', color: '#2F80ED' },
  { slug: 'jetbrains', name: 'JetBrains', ar: 'جيت برينز', category: 'برمجة وتطوير', color: '#FFFFFF' },
  { slug: 'git', name: 'Git', ar: 'جيت', category: 'برمجة وتطوير', color: '#F05032' },
  { slug: 'gnu', name: 'GNU / Ghidra', ar: 'جنو هندسة عكسية', category: 'برمجة وتطوير', color: '#A42E2B' },
  { slug: 'wireshark', name: 'Wireshark', ar: 'وايرشارك شبكات', category: 'برمجة وتطوير', color: '#1679A7' },
  { slug: 'kalilinux', name: 'Kali Linux', ar: 'كالي لينكس أمن سيبراني', category: 'برمجة وتطوير', color: '#557C94' },

  // دعم مادي ومتاجر
  { slug: 'patreon', name: 'Patreon', ar: 'باتريون دعم اشتراك', category: 'دعم مادي ومتاجر', color: '#FF424D' },
  { slug: 'kofi', name: 'Ko-fi', ar: 'كوفي دعم تبرع', category: 'دعم مادي ومتاجر', color: '#FF5E5B' },
  { slug: 'buymeacoffee', name: 'Buy Me a Coffee', ar: 'اشتر لي قهوة دعم', category: 'دعم مادي ومتاجر', color: '#FFDD00' },
  { slug: 'paypal', name: 'PayPal', ar: 'باي بال دفع تحويل', category: 'دعم مادي ومتاجر', color: '#0070BA' },
  { slug: 'gumroad', name: 'Gumroad', ar: 'قم رود متجر رقمي', category: 'دعم مادي ومتاجر', color: '#FF90E8' },
  { slug: 'githubsponsors', name: 'GitHub Sponsors', ar: 'رعاة جيت هب', category: 'دعم مادي ومتاجر', color: '#EA4AAA' },
  { slug: 'opencollective', name: 'Open Collective', ar: 'أوبن كوليكتيف', category: 'دعم مادي ومتاجر', color: '#7FADF2' },
  { slug: 'stripe', name: 'Stripe', ar: 'سترايب مدفوعات', category: 'دعم مادي ومتاجر', color: '#635BFF' },
  { slug: 'shopify', name: 'Shopify', ar: 'شوبيفاي متجر', category: 'دعم مادي ومتاجر', color: '#7AB55C' },
  { slug: 'woocommerce', name: 'WooCommerce', ar: 'ووكومرس متجر', category: 'دعم مادي ومتاجر', color: '#96588A' },
  { slug: 'etsy', name: 'Etsy', ar: 'إتسي متجر', category: 'دعم مادي ومتاجر', color: '#F16521' },
  { slug: 'amazon', name: 'Amazon', ar: 'أمازون', category: 'دعم مادي ومتاجر', color: '#FF9900' },
  { slug: 'aliexpress', name: 'AliExpress', ar: 'علي إكسبريس', category: 'دعم مادي ومتاجر', color: '#FF4747' },
  { slug: 'fiverr', name: 'Fiverr', ar: 'فايفر خدمات', category: 'دعم مادي ومتاجر', color: '#1DBF73' },
  { slug: 'upwork', name: 'Upwork', ar: 'أب وورك عمل حر', category: 'دعم مادي ومتاجر', color: '#14A800' },
  { slug: 'freelancer', name: 'Freelancer', ar: 'فريلانسر', category: 'دعم مادي ومتاجر', color: '#29B2FE' },
  { slug: 'lemonsqueezy', name: 'Lemon Squeezy', ar: 'ليمون سكويزي', category: 'دعم مادي ومتاجر', color: '#FFC233' },
  { slug: 'paddle', name: 'Paddle', ar: 'بادل مدفوعات', category: 'دعم مادي ومتاجر', color: '#FFCD00' },
  { slug: 'bitcoin', name: 'Bitcoin', ar: 'بيتكوين عملات رقمية', category: 'دعم مادي ومتاجر', color: '#F7931A' },
  { slug: 'ethereum', name: 'Ethereum', ar: 'إيثيريوم', category: 'دعم مادي ومتاجر', color: '#3C3C3D' },
  { slug: 'tether', name: 'USDT / Tether', ar: 'تيثر دولار رقمي', category: 'دعم مادي ومتاجر', color: '#26A17B' },
  { slug: 'binance', name: 'Binance', ar: 'باينانس', category: 'دعم مادي ومتاجر', color: '#F0B90B' },
  { slug: 'applepay', name: 'Apple Pay', ar: 'أبل باي', category: 'دعم مادي ومتاجر', color: '#FFFFFF' },
  { slug: 'googlepay', name: 'Google Pay', ar: 'جوجل باي', category: 'دعم مادي ومتاجر', color: '#FFFFFF' },
  { slug: 'cashapp', name: 'Cash App', ar: 'كاش أب', category: 'دعم مادي ومتاجر', color: '#00D632' },
  { slug: 'liberapay', name: 'Liberapay', ar: 'ليبراباي تبرع', category: 'دعم مادي ومتاجر', color: '#F6C915' },
  { slug: 'throne', name: 'Throne', ar: 'ثرون هدايا', category: 'دعم مادي ومتاجر', color: '#A855F7' },

  // تصميم ومحتوى
  { slug: 'spotify', name: 'Spotify', ar: 'سبوتيفاي موسيقى بودكاست', category: 'تصميم ومحتوى', color: '#1DB954' },
  { slug: 'soundcloud', name: 'SoundCloud', ar: 'ساوند كلاود صوتيات', category: 'تصميم ومحتوى', color: '#FF5500' },
  { slug: 'applemusic', name: 'Apple Music', ar: 'أبل ميوزك', category: 'تصميم ومحتوى', color: '#FA243C' },
  { slug: 'youtubemusic', name: 'YouTube Music', ar: 'يوتيوب ميوزك', category: 'تصميم ومحتوى', color: '#FF0000' },
  { slug: 'bandcamp', name: 'Bandcamp', ar: 'باند كامب موسيقى', category: 'تصميم ومحتوى', color: '#1DA0C3' },
  { slug: 'figma', name: 'Figma', ar: 'فيغما تصميم واجهات', category: 'تصميم ومحتوى', color: '#F24E1E' },
  { slug: 'canva', name: 'Canva', ar: 'كانفا تصميم', category: 'تصميم ومحتوى', color: '#00C4CC' },
  { slug: 'blender', name: 'Blender', ar: 'بلندر ثلاثي الأبعاد', category: 'تصميم ومحتوى', color: '#F5792A' },
  { slug: 'behance', name: 'Behance', ar: 'بيهانس معرض أعمال', category: 'تصميم ومحتوى', color: '#1769FF' },
  { slug: 'dribbble', name: 'Dribbble', ar: 'دريبل تصميم', category: 'تصميم ومحتوى', color: '#EA4C89' },
  { slug: 'deviantart', name: 'DeviantArt', ar: 'ديفيانت آرت رسوم', category: 'تصميم ومحتوى', color: '#05CC47' },
  { slug: 'artstation', name: 'ArtStation', ar: 'آرت ستيشن رسومات ألعاب', category: 'تصميم ومحتوى', color: '#13AFF0' },
  { slug: 'pixiv', name: 'Pixiv', ar: 'بيكسيف أنمي رسم', category: 'تصميم ومحتوى', color: '#0096FA' },
  { slug: 'obsstudio', name: 'OBS Studio', ar: 'أو بي إس تسجيل وبث', category: 'تصميم ومحتوى', color: '#FFFFFF' },
  { slug: 'davinciresolve', name: 'DaVinci Resolve', ar: 'دافنشي ريزولف مونتاج', category: 'تصميم ومحتوى', color: '#FFFFFF' },
  { slug: 'audacity', name: 'Audacity', ar: 'أوداسيتي هندسة صوت', category: 'تصميم ومحتوى', color: '#0000CC' },
  { slug: 'gimp', name: 'GIMP', ar: 'جيمب تعديل صور', category: 'تصميم ومحتوى', color: '#5C5543' },
  { slug: 'inkscape', name: 'Inkscape', ar: 'إنكسكيب فيكتور', category: 'تصميم ومحتوى', color: '#FFFFFF' },
  { slug: 'krita', name: 'Krita', ar: 'كريتا رسم رقمي', category: 'تصميم ومحتوى', color: '#3BABFF' },
  { slug: 'aseprite', name: 'Aseprite', ar: 'إيسبرايت بكسل آرت', category: 'تصميم ومحتوى', color: '#FFFFFF' },
  { slug: 'vimeo', name: 'Vimeo', ar: 'فيميو فيديو', category: 'تصميم ومحتوى', color: '#1AB7EA' },
  { slug: 'dailymotion', name: 'Dailymotion', ar: 'ديلي موشن', category: 'تصميم ومحتوى', color: '#0066DC' },
  { slug: 'imdb', name: 'IMDb', ar: 'آي إم دي بي أفلام', category: 'تصميم ومحتوى', color: '#F5C518' },
  { slug: 'letterboxd', name: 'Letterboxd', ar: 'ليتربوكسد أفلام', category: 'تصميم ومحتوى', color: '#00E054' },
  { slug: 'myanimelist', name: 'MyAnimeList', ar: 'ماي أنمي ليست', category: 'تصميم ومحتوى', color: '#2E51A2' },
  { slug: 'anilist', name: 'AniList', ar: 'أني ليست أنمي مانجا', category: 'تصميم ومحتوى', color: '#02A9FF' },
  { slug: 'crunchyroll', name: 'Crunchyroll', ar: 'كرانشي رول أنمي', category: 'تصميم ومحتوى', color: '#F47521' },
  { slug: 'netflix', name: 'Netflix', ar: 'نتفليكس', category: 'تصميم ومحتوى', color: '#E50914' },
  { slug: 'unsplash', name: 'Unsplash', ar: 'أنسبلاش صور', category: 'تصميم ومحتوى', color: '#FFFFFF' },
  { slug: 'pexels', name: 'Pexels', ar: 'بيكسلز صور', category: 'تصميم ومحتوى', color: '#05A081' },
  { slug: 'fontawesome', name: 'Font Awesome', ar: 'فونت أوسم أيقونات', category: 'تصميم ومحتوى', color: '#538DD7' },
  { slug: 'framer', name: 'Framer', ar: 'فريمر تصميم مواقع', category: 'تصميم ومحتوى', color: '#0055FF' },
  { slug: 'webflow', name: 'Webflow', ar: 'ويب فلو', category: 'تصميم ومحتوى', color: '#146EF5' },

  // إنتاجية وأدوات
  { slug: 'linktree', name: 'Linktree', ar: 'لينك تري روابط', category: 'إنتاجية وأدوات', color: '#43E55E' },
  { slug: 'notion', name: 'Notion', ar: 'نوشن ملاحظات تنظيم', category: 'إنتاجية وأدوات', color: '#FFFFFF' },
  { slug: 'obsidian', name: 'Obsidian', ar: 'أوبسيديان ملاحظات معرفة', category: 'إنتاجية وأدوات', color: '#7C3AED' },
  { slug: 'googledrive', name: 'Google Drive', ar: 'جوجل درايف تخزين سحابي', category: 'إنتاجية وأدوات', color: '#4285F4' },
  { slug: 'dropbox', name: 'Dropbox', ar: 'دروب بوكس ملفات', category: 'إنتاجية وأدوات', color: '#0061FF' },
  { slug: 'mega', name: 'MEGA', ar: 'ميجا رفع ملفات', category: 'إنتاجية وأدوات', color: '#D9272E' },
  { slug: 'mediafire', name: 'MediaFire', ar: 'ميديا فاير تحميل', category: 'إنتاجية وأدوات', color: '#0070F0' },
  { slug: 'nextcloud', name: 'Nextcloud', ar: 'نكست كلاود سحابة', category: 'إنتاجية وأدوات', color: '#0082C9' },
  { slug: 'trello', name: 'Trello', ar: 'تريلو مهام', category: 'إنتاجية وأدوات', color: '#0052CC' },
  { slug: 'linear', name: 'Linear', ar: 'لينير مهام مشاريع', category: 'إنتاجية وأدوات', color: '#5E6AD2' },
  { slug: 'jira', name: 'Jira', ar: 'جيرا', category: 'إنتاجية وأدوات', color: '#0052CC' },
  { slug: 'asana', name: 'Asana', ar: 'أسانا', category: 'إنتاجية وأدوات', color: '#F06A6A' },
  { slug: 'clickup', name: 'ClickUp', ar: 'كليك أب', category: 'إنتاجية وأدوات', color: '#7B68EE' },
  { slug: 'airtable', name: 'Airtable', ar: 'إيرتيبل جداول', category: 'إنتاجية وأدوات', color: '#18BFFF' },
  { slug: 'googlecalendar', name: 'Google Calendar', ar: 'تقويم جوجل مواعيد', category: 'إنتاجية وأدوات', color: '#4285F4' },
  { slug: 'calendly', name: 'Calendly', ar: 'كالندلي حجز موعد', category: 'إنتاجية وأدوات', color: '#006BFF' },
  { slug: 'wordpress', name: 'WordPress', ar: 'ووردبريس مدونة موقع', category: 'إنتاجية وأدوات', color: '#21759B' },
  { slug: 'ghost', name: 'Ghost', ar: 'غوست مدونة', category: 'إنتاجية وأدوات', color: '#FFFFFF' },
  { slug: 'wikipedia', name: 'Wikipedia', ar: 'ويكيبيديا موسوعة', category: 'إنتاجية وأدوات', color: '#FFFFFF' },
  { slug: 'fandom', name: 'Fandom Wiki', ar: 'فاندوم ويكي ألعاب', category: 'إنتاجية وأدوات', color: '#FA005A' },
  { slug: 'archiveofourown', name: 'Archive of Our Own', ar: 'أرشيف قصص', category: 'إنتاجية وأدوات', color: '#990000' },
  { slug: 'goodreads', name: 'Goodreads', ar: 'جود ريدز كتب', category: 'إنتاجية وأدوات', color: '#F4F1EA' },
  { slug: 'duolingo', name: 'Duolingo', ar: 'دولينجو لغات', category: 'إنتاجية وأدوات', color: '#58CC02' },
  { slug: 'coursera', name: 'Coursera', ar: 'كورسيرا دورات', category: 'إنتاجية وأدوات', color: '#0056D2' },
  { slug: 'udemy', name: 'Udemy', ar: 'يوديمي دورات', category: 'إنتاجية وأدوات', color: '#A435F0' },
  { slug: 'khanacademy', name: 'Khan Academy', ar: 'أكاديمية خان', category: 'إنتاجية وأدوات', color: '#14BF96' },
  { slug: 'crowdin', name: 'Crowdin', ar: 'كراودين ترجمة تعريب', category: 'إنتاجية وأدوات', color: '#2E3340' },
  { slug: 'weblate', name: 'Weblate', ar: 'ويبليت ترجمة تعريب', category: 'إنتاجية وأدوات', color: '#144D3F' },
  { slug: 'transifex', name: 'Transifex', ar: 'ترانسيفكس ترجمة', category: 'إنتاجية وأدوات', color: '#0065FF' },
  { slug: 'deepl', name: 'DeepL', ar: 'ديب إل ترجمة', category: 'إنتاجية وأدوات', color: '#0F2B46' },
  { slug: 'googletranslate', name: 'Google Translate', ar: 'ترجمة جوجل', category: 'إنتاجية وأدوات', color: '#4285F4' },
  { slug: 'bitwarden', name: 'Bitwarden', ar: 'بت واردن كلمات مرور', category: 'إنتاجية وأدوات', color: '#175DDC' },
  { slug: '1password', name: '1Password', ar: 'ون باسورد', category: 'إنتاجية وأدوات', color: '#0094F5' },
  { slug: 'tailscale', name: 'Tailscale', ar: 'تيل سكيل شبكة', category: 'إنتاجية وأدوات', color: '#FFFFFF' },
  { slug: 'wireguard', name: 'WireGuard', ar: 'واير جارد', category: 'إنتاجية وأدوات', color: '#88171A' },
  { slug: 'protonvpn', name: 'Proton VPN', ar: 'بروتون في بي إن', category: 'إنتاجية وأدوات', color: '#6D4AFF' },
  { slug: 'torbrowser', name: 'Tor', ar: 'تور خصوصية', category: 'إنتاجية وأدوات', color: '#7D4698' },
  { slug: 'rss', name: 'RSS Feed', ar: 'آر إس إس خلاصة', category: 'إنتاجية وأدوات', color: '#FFA500' },
  { slug: 'internetarchive', name: 'Internet Archive', ar: 'أرشيف الإنترنت', category: 'إنتاجية وأدوات', color: '#FFFFFF' },
  { slug: 'waybackmachine', name: 'Wayback Machine', ar: 'واي باك ماشين', category: 'إنتاجية وأدوات', color: '#FFFFFF' },
  { slug: 'virustotal', name: 'VirusTotal', ar: 'فايروس توتال فحص', category: 'إنتاجية وأدوات', color: '#394EFF' },
  { slug: 'speedtest', name: 'Speedtest', ar: 'سبيد تست سرعة نت', category: 'إنتاجية وأدوات', color: '#141526' },
  { slug: 'raycast', name: 'Raycast', ar: 'رايكاست', category: 'إنتاجية وأدوات', color: '#FF6363' },
  { slug: 'obsidian', name: 'Obsidian Vault', ar: 'خزنة أوبسيديان', category: 'إنتاجية وأدوات', color: '#A855F7' },
  { slug: 'apple', name: 'Apple', ar: 'أبل آيفون ماك', category: 'إنتاجية وأدوات', color: '#FFFFFF' },
  { slug: 'android', name: 'Android', ar: 'أندرويد جوال', category: 'إنتاجية وأدوات', color: '#3DDC84' },
  { slug: 'windows', name: 'Windows', ar: 'ويندوز حاسوب', category: 'إنتاجية وأدوات', color: '#0078D4' },
  { slug: 'googlechrome', name: 'Chrome', ar: 'كروم متصفح', category: 'إنتاجية وأدوات', color: '#4285F4' },
  { slug: 'firefox', name: 'Firefox', ar: 'فايرفوكس متصفح', category: 'إنتاجية وأدوات', color: '#FF7139' },
  { slug: 'brave', name: 'Brave', ar: 'بريف متصفح', category: 'إنتاجية وأدوات', color: '#FB542B' },
  { slug: 'zenbrowser', name: 'Zen Browser', ar: 'زين متصفح', category: 'إنتاجية وأدوات', color: '#FFFFFF' },
];

export function normalizeHexColor(color, fallback = 'ffffff') {
  const cleaned = String(color || '')
    .trim()
    .replace(/^#/, '')
    .replace(/[^0-9a-fA-F]/g, '');
  if (cleaned.length === 3 || cleaned.length === 6) {
    return cleaned.toLowerCase();
  }
  return fallback;
}

export function normalizeSimpleIconSlug(input) {
  return String(input || '')
    .trim()
    .toLowerCase()
    .replace(/\+/g, 'plus')
    .replace(/#/g, 'sharp')
    .replace(/\./g, 'dot')
    .replace(/[^a-z0-9]/g, '');
}

export function getSimpleIconUrl(slug, colorHex = '#ffffff') {
  const safeSlug = encodeURIComponent(String(slug || 'link').trim().toLowerCase());
  const safeColor = normalizeHexColor(colorHex, 'ffffff');
  return `https://cdn.simpleicons.org/${safeSlug}/${safeColor}`;
}

export function extractDomainFromUrl(rawUrl) {
  const value = String(rawUrl || '').trim();
  if (!value) return '';
  try {
    const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;
    const parsed = new URL(withProtocol);
    return parsed.hostname;
  } catch {
    return '';
  }
}

export function getAutoFaviconUrl(rawUrl) {
  const domain = extractDomainFromUrl(rawUrl);
  if (!domain) return '';
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
}

export function resolveBioIconUrl(iconType, iconValue, iconColor = '#ffffff') {
  if (iconType === 'simple_icon') {
    return getSimpleIconUrl(iconValue, iconColor);
  }
  if (iconType === 'auto_favicon') {
    if (/^https?:\/\//i.test(String(iconValue || ''))) {
      return iconValue;
    }
    return getAutoFaviconUrl(iconValue);
  }
  if (iconType === 'custom_upload') {
    return String(iconValue || '').trim();
  }
  return getSimpleIconUrl(iconValue || 'link', iconColor);
}

export function renderBioIconHtml(iconType, iconValue, iconColor, title = '', sizeClass = 'w-7 h-7') {
  const url = resolveBioIconUrl(iconType, iconValue, iconColor);
  const initial = escapeHtml((String(title || '?').trim()[0] || '🔗').toUpperCase());
  if (!url) {
    return `<span class="text-base font-black text-white">${initial}</span>`;
  }
  return `<img
    src="${escapeHtml(url)}"
    alt="${escapeHtml(title || 'أيقونة')}"
    loading="lazy"
    class="${sizeClass} object-contain select-none"
    onerror="this.style.display='none'; if (this.nextElementSibling) this.nextElementSibling.style.display='inline-flex';"
  /><span style="display:none;" class="items-center justify-center text-base font-black text-white">${initial}</span>`;
}

export function searchBioIcons(query = '', category = 'الكل') {
  const q = String(query || '').trim().toLowerCase();
  return BIO_ICONS_CATALOG.filter((item) => {
    if (category && category !== 'الكل' && item.category !== category) {
      return false;
    }
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.slug.toLowerCase().includes(q) ||
      item.ar.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });
}
