import React, { useState, useCallback, useRef } from 'react';
import { detectPlatform, isValidUrl, cleanUrl, Platform } from './utils/platformDetector';
import { fetchVideoInfo, VideoInfo, VideoFormat, downloadFromBackend } from './utils/downloadService';
import { ToastManager } from './components/Toast';
import {
  getPlatformIcon,
  DownloadIcon,
  MusicIcon,
  VideoIcon,
  PasteIcon,
  SearchIcon,
  CloseIcon,
  GlobeIcon,
  SpeedIcon,
  ShieldIcon,
  StarIcon,
  YouTubeIcon,
  InstagramIcon,
  FacebookIcon,
  TikTokIcon,
  TwitterIcon,
  SnapchatIcon,
  RedditIcon,
  VimeoIcon,
  TwitchIcon,
  LinkedInIcon,
  PinterestIcon,
} from './components/PlatformIcons';

type AppState = 'idle' | 'detecting' | 'fetching' | 'ready' | 'downloading';

interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
}

export default function App() {
  const [url, setUrl] = useState('');
  const [appState, setAppState] = useState<AppState>('idle');
  const [detectedPlatform, setDetectedPlatform] = useState<Platform | null>(null);
  const [videoInfo, setVideoInfo] = useState<VideoInfo | null>(null);
  const [selectedFormat, setSelectedFormat] = useState<VideoFormat | null>(null);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [activeTab, setActiveTab] = useState<'video' | 'audio'>('video');
  const [imgError, setImgError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const addToast = useCallback((message: string, type: ToastItem['type']) => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handlePaste = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrl(text.trim());
        addToast('تم لصق الرابط بنجاح ✓', 'success');
      }
    } catch {
      inputRef.current?.focus();
      addToast('يرجى لصق الرابط يدوياً', 'info');
    }
  }, [addToast]);

  const handleClear = useCallback(() => {
    setUrl('');
    setAppState('idle');
    setDetectedPlatform(null);
    setVideoInfo(null);
    setSelectedFormat(null);
    setDownloadProgress(0);
    setImgError(false);
    inputRef.current?.focus();
  }, []);

  const handleAnalyze = useCallback(async () => {
    const cleanedUrl = cleanUrl(url);

    if (!cleanedUrl) {
      addToast('الرجاء إدخال رابط الفيديو أولاً', 'warning');
      inputRef.current?.focus();
      return;
    }

    if (!isValidUrl(cleanedUrl)) {
      addToast('الرابط غير صالح، يرجى التحقق منه والمحاولة مرة أخرى', 'error');
      return;
    }

    // Detect platform
    setAppState('detecting');
    const platform = detectPlatform(cleanedUrl);
    setDetectedPlatform(platform);
    addToast(`تم اكتشاف منصة ${platform.nameAr} ✓`, 'info');

    // Fetch video info
    setAppState('fetching');

    try {
      const info = await fetchVideoInfo(cleanedUrl, platform);
      setVideoInfo(info);
      setSelectedFormat(info.formats.find((f) => f.type === 'video') || info.formats[0]);
      setActiveTab('video');
      setAppState('ready');
      setImgError(false);
      addToast('تم تحليل الفيديو بنجاح! اختر جودة التنزيل', 'success');
    } catch {
      setAppState('idle');
      addToast('فشل في تحليل الرابط، يرجى المحاولة مرة أخرى', 'error');
    }
  }, [url, addToast]);

  const handleDownload = useCallback(async () => {
    if (!selectedFormat || !videoInfo || !detectedPlatform) return;

    setAppState('downloading');
    setDownloadProgress(0);

    addToast(
      `جاري التنزيل بجودة ${selectedFormat.quality} (${selectedFormat.type === 'audio' ? 'صوت' : 'فيديو'})`,
      'info'
    );

    try {
      await downloadFromBackend(
        videoInfo.originalUrl,
        selectedFormat,
        videoInfo.title,
        (pct) => setDownloadProgress(pct)
      );
      setDownloadProgress(100);
      setTimeout(() => {
        setAppState('ready');
        setDownloadProgress(0);
        addToast('اكتمل التنزيل وتم حفظ الملف على جهازك ✓', 'success');
      }, 600);
    } catch (e: any) {
      setAppState('ready');
      setDownloadProgress(0);
      addToast(e?.message || 'حدث خطأ أثناء التنزيل، يرجى المحاولة مرة أخرى', 'error');
    }
  }, [selectedFormat, videoInfo, detectedPlatform, addToast]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') handleAnalyze();
    },
    [handleAnalyze]
  );

  const videoFormats = videoInfo?.formats.filter((f) => f.type === 'video') || [];
  const audioFormats = videoInfo?.formats.filter((f) => f.type === 'audio') || [];

  const isLoading = appState === 'detecting' || appState === 'fetching';

  return (
    <div className="min-h-screen hero-bg" dir="rtl">
      <ToastManager toasts={toasts} onRemove={removeToast} />

      {/* Header */}
      <header className="relative z-10 border-b border-slate-800/60 backdrop-blur-sm bg-slate-900/40">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shadow-lg pulse-glow">
                  <DownloadIcon className="w-6 h-6 text-white" />
                </div>
              </div>
              <div>
                <h1 className="text-xl font-black text-white leading-tight">
                  منصة <span className="gradient-text">الغربي</span>
                </h1>
                <p className="text-slate-400 text-xs font-medium">لتنزيل الفيديوهات</p>
              </div>
            </div>

            {/* Stats */}
            <div className="hidden md:flex items-center gap-6">
              <div className="text-center">
                <p className="text-white font-bold text-lg">+50</p>
                <p className="text-slate-400 text-xs">منصة مدعومة</p>
              </div>
              <div className="w-px h-10 bg-slate-700" />
              <div className="text-center">
                <p className="text-white font-bold text-lg">مجاناً</p>
                <p className="text-slate-400 text-xs">بدون اشتراك</p>
              </div>
              <div className="w-px h-10 bg-slate-700" />
              <div className="text-center">
                <p className="text-white font-bold text-lg">4K</p>
                <p className="text-slate-400 text-xs">أعلى جودة</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-5xl mx-auto px-4 py-12">

        {/* Hero Title */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 bg-blue-500/10 border border-blue-500/20 rounded-full px-5 py-2 mb-6">
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
            <span className="text-blue-300 text-sm font-medium">تنزيل سريع وآمن من جميع المنصات</span>
          </div>

          <h2 className="text-4xl md:text-6xl font-black text-white mb-4 leading-tight">
            نزّل أي فيديو من
            <br />
            <span className="gradient-text">أي منصة</span> في ثوانٍ
          </h2>
          <p className="text-slate-400 text-lg max-w-xl mx-auto">
            الصق رابط الفيديو واحصل على أعلى جودة متاحة بضغطة واحدة — بدون إعلانات، بدون تسجيل
          </p>
        </div>

        {/* Main Download Box */}
        <div className="bg-slate-800/50 backdrop-blur-md border border-slate-700/50 rounded-3xl p-6 md:p-8 mb-8 shadow-2xl">

          {/* Platform Detection Indicator */}
          {detectedPlatform && appState !== 'idle' && (
            <div className={`flex items-center gap-3 mb-5 p-3 rounded-xl bg-slate-900/50 border border-slate-700/30`}>
              <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${detectedPlatform.gradient} flex items-center justify-center flex-shrink-0`}>
                {getPlatformIcon(detectedPlatform.id, 'w-5 h-5 text-white')}
              </div>
              <div className="flex-1">
                <p className="text-white text-sm font-semibold">تم اكتشاف: {detectedPlatform.nameAr}</p>
                <p className="text-slate-400 text-xs truncate max-w-xs">{url.slice(0, 60)}{url.length > 60 ? '...' : ''}</p>
              </div>
              {appState === 'ready' && (
                <span className="text-green-400 text-xs font-medium bg-green-400/10 px-2 py-1 rounded-lg">✓ جاهز</span>
              )}
            </div>
          )}

          {/* URL Input */}
          <div className="relative flex flex-col sm:flex-row gap-3 mb-4">
            <div className="relative flex-1">
              <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">
                <GlobeIcon className="w-5 h-5" />
              </div>
              <input
                ref={inputRef}
                type="url"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  if (appState === 'ready' || appState === 'downloading') {
                    setAppState('idle');
                    setVideoInfo(null);
                    setDetectedPlatform(null);
                  }
                }}
                onKeyDown={handleKeyDown}
                placeholder="الصق رابط الفيديو هنا... (يوتيوب، إنستقرام، تيك توك...)"
                disabled={isLoading || appState === 'downloading'}
                className="
                  w-full bg-slate-900/80 text-white placeholder-slate-500
                  border border-slate-600/50 rounded-2xl
                  pr-12 pl-4 py-4 text-base font-medium
                  focus:outline-none focus:border-blue-500/60 input-glow
                  transition-all duration-200
                  disabled:opacity-50 disabled:cursor-not-allowed
                "
              />
              {url && (
                <button
                  onClick={handleClear}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
                >
                  <CloseIcon className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Paste Button */}
            <button
              onClick={handlePaste}
              disabled={isLoading || appState === 'downloading'}
              className="
                flex items-center gap-2 px-5 py-4 rounded-2xl
                bg-slate-700/80 border border-slate-600/50
                text-slate-300 hover:text-white hover:bg-slate-600/80
                transition-all duration-200 font-medium text-sm
                disabled:opacity-50 disabled:cursor-not-allowed
                flex-shrink-0 whitespace-nowrap
              "
            >
              <PasteIcon className="w-4 h-4" />
              لصق
            </button>
          </div>

          {/* Analyze Button */}
          {appState !== 'ready' && appState !== 'downloading' ? (
            <button
              onClick={handleAnalyze}
              disabled={isLoading || !url.trim()}
              className="
                w-full download-btn
                text-white font-bold text-lg
                rounded-2xl py-4 px-8
                flex items-center justify-center gap-3
                disabled:opacity-50 disabled:cursor-not-allowed
                disabled:transform-none disabled:shadow-none
              "
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>
                    {appState === 'detecting' ? 'جاري فحص الرابط...' : 'جاري تحليل الفيديو...'}
                  </span>
                </>
              ) : (
                <>
                  <SearchIcon className="w-5 h-5" />
                  <span>فحص الرابط وتحليل الفيديو</span>
                </>
              )}
            </button>
          ) : null}

          {/* Loading Animation */}
          {isLoading && (
            <div className="mt-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-slate-400 text-sm">
                  {appState === 'detecting' ? '🔍 فحص المنصة...' : '⚙️ جلب معلومات الفيديو...'}
                </span>
                <span className="text-blue-400 text-sm font-medium">يرجى الانتظار</span>
              </div>
              <div className="h-1 bg-slate-700 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full shimmer" style={{ width: '60%' }} />
              </div>

              {/* Skeleton Cards */}
              <div className="mt-5 space-y-3">
                <div className="h-40 rounded-2xl shimmer" />
                <div className="grid grid-cols-3 gap-3">
                  <div className="h-16 rounded-xl shimmer" />
                  <div className="h-16 rounded-xl shimmer" />
                  <div className="h-16 rounded-xl shimmer" />
                </div>
              </div>
            </div>
          )}

          {/* Video Info Card */}
          {appState === 'ready' && videoInfo && (
            <div className="mt-2 animate-fade-in">

              {/* Thumbnail + Info */}
              <div className="flex flex-col sm:flex-row gap-4 mb-6 bg-slate-900/50 rounded-2xl p-4 border border-slate-700/30">
                <div className="relative w-full sm:w-48 flex-shrink-0">
                  {!imgError ? (
                    <img
                      src={videoInfo.thumbnail}
                      alt={videoInfo.title}
                      onError={() => setImgError(true)}
                      className="w-full sm:w-48 h-32 object-cover rounded-xl"
                    />
                  ) : (
                    <div className="w-full sm:w-48 h-32 rounded-xl bg-gradient-to-br from-slate-700 to-slate-800 flex items-center justify-center">
                      <VideoIcon className="w-12 h-12 text-slate-500" />
                    </div>
                  )}
                  <div className="absolute bottom-2 left-2 bg-black/70 text-white text-xs px-2 py-0.5 rounded-md">
                    {videoInfo.duration}
                  </div>
                  <div className={`absolute top-2 right-2 bg-gradient-to-br ${detectedPlatform?.gradient} p-1.5 rounded-lg`}>
                    {getPlatformIcon(detectedPlatform?.id || 'other', 'w-4 h-4 text-white')}
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="text-white font-bold text-lg mb-2 leading-snug">{videoInfo.title}</h3>
                  <div className="flex flex-wrap gap-3 text-sm">
                    <span className="text-slate-400">
                      <span className="text-slate-300">📺 المنصة:</span> {videoInfo.platform}
                    </span>
                    <span className="text-slate-400">
                      <span className="text-slate-300">👁️ المشاهدات:</span> {videoInfo.views}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="bg-green-500/10 text-green-400 border border-green-500/20 text-xs px-3 py-1 rounded-full">
                      ✓ تم التحليل بنجاح
                    </span>
                    <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 text-xs px-3 py-1 rounded-full">
                      {videoInfo.formats.length} صيغة متاحة
                    </span>
                  </div>
                </div>
              </div>

              {/* Format Selection Tabs */}
              <div className="mb-4">
                <div className="flex gap-2 mb-4">
                  <button
                    onClick={() => {
                      setActiveTab('video');
                      setSelectedFormat(videoFormats[0]);
                    }}
                    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                      activeTab === 'video'
                        ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg'
                        : 'bg-slate-700/50 text-slate-400 hover:text-white border border-slate-600/30'
                    }`}
                  >
                    <VideoIcon className="w-4 h-4" />
                    فيديو ({videoFormats.length})
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('audio');
                      setSelectedFormat(audioFormats[0]);
                    }}
                    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                      activeTab === 'audio'
                        ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                        : 'bg-slate-700/50 text-slate-400 hover:text-white border border-slate-600/30'
                    }`}
                  >
                    <MusicIcon className="w-4 h-4" />
                    صوت ({audioFormats.length})
                  </button>
                </div>

                {/* Format Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {(activeTab === 'video' ? videoFormats : audioFormats).map((format) => (
                    <button
                      key={format.id}
                      onClick={() => setSelectedFormat(format)}
                      className={`
                        format-badge rounded-xl p-3 text-right transition-all cursor-pointer
                        ${selectedFormat?.id === format.id ? 'selected' : ''}
                      `}
                    >
                      <div className="text-lg mb-1">{format.icon}</div>
                      <div className={`text-sm font-bold ${selectedFormat?.id === format.id ? 'text-white' : 'text-slate-200'}`}>
                        {format.quality}
                      </div>
                      <div className={`text-xs ${selectedFormat?.id === format.id ? 'text-blue-100' : 'text-slate-400'}`}>
                        {format.label}
                      </div>
                      {format.size && (
                        <div className={`text-xs mt-1 ${selectedFormat?.id === format.id ? 'text-blue-100' : 'text-slate-500'}`}>
                          {format.size}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Selected Format Summary */}
              {selectedFormat && (
                <div className="mb-4 p-3 bg-slate-900/50 rounded-xl border border-blue-500/20 flex items-center gap-3">
                  <span className="text-2xl">{selectedFormat.icon}</span>
                  <div className="flex-1">
                    <p className="text-white text-sm font-semibold">
                      الصيغة المختارة: {selectedFormat.quality} {selectedFormat.type === 'audio' ? '(صوت)' : '(فيديو)'}
                    </p>
                    <p className="text-slate-400 text-xs">
                      {selectedFormat.ext.toUpperCase()} • {selectedFormat.label} {selectedFormat.size && `• ${selectedFormat.size}`}
                    </p>
                  </div>
                  <span className="text-blue-400 text-xs bg-blue-500/10 px-2 py-1 rounded-lg">✓ محدد</span>
                </div>
              )}

              {/* Download Button */}
              <button
                onClick={handleDownload}
                disabled={!selectedFormat || (appState as string) === 'downloading'}
                className="
                  w-full download-btn
                  text-white font-bold text-lg
                  rounded-2xl py-4 px-8
                  flex items-center justify-center gap-3
                  disabled:opacity-50 disabled:cursor-not-allowed
                "
              >
                <DownloadIcon className="w-6 h-6" />
                <span>
                  تنزيل الآن
                  {selectedFormat ? ` — ${selectedFormat.quality} ${selectedFormat.type === 'audio' ? '🎵' : '🎬'}` : ''}
                </span>
              </button>
            </div>
          )}

          {/* Download Progress */}
          {appState === 'downloading' && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-white font-semibold text-sm flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-blue-400/30 border-t-blue-400 rounded-full animate-spin" />
                  جاري التحضير للتنزيل...
                </span>
                <span className="text-blue-400 font-bold text-sm">{Math.round(downloadProgress)}%</span>
              </div>
              <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full transition-all duration-300"
                  style={{ width: `${downloadProgress}%` }}
                />
              </div>
              <p className="text-slate-400 text-xs mt-2 text-center">
                سيتم فتح صفحة التنزيل تلقائياً...
              </p>
            </div>
          )}
        </div>

        {/* Supported Platforms Grid */}
        <div className="mb-12">
          <h3 className="text-white font-bold text-xl text-center mb-6">
            المنصات المدعومة
            <span className="text-slate-400 font-normal text-base mr-2">— أكثر من 50 موقع</span>
          </h3>
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-11 gap-3">
            {[
              { id: 'youtube', name: 'يوتيوب', color: '#FF0000', icon: <YouTubeIcon className="w-6 h-6" /> },
              { id: 'instagram', name: 'إنستقرام', color: '#E1306C', icon: <InstagramIcon className="w-6 h-6" /> },
              { id: 'facebook', name: 'فيسبوك', color: '#1877F2', icon: <FacebookIcon className="w-6 h-6" /> },
              { id: 'tiktok', name: 'تيك توك', color: '#010101', icon: <TikTokIcon className="w-6 h-6" /> },
              { id: 'twitter', name: 'X', color: '#1DA1F2', icon: <TwitterIcon className="w-6 h-6" /> },
              { id: 'snapchat', name: 'سناب', color: '#FFFC00', icon: <SnapchatIcon className="w-6 h-6" /> },
              { id: 'reddit', name: 'ريديت', color: '#FF4500', icon: <RedditIcon className="w-6 h-6" /> },
              { id: 'vimeo', name: 'فيميو', color: '#1AB7EA', icon: <VimeoIcon className="w-6 h-6" /> },
              { id: 'twitch', name: 'تويتش', color: '#9147FF', icon: <TwitchIcon className="w-6 h-6" /> },
              { id: 'linkedin', name: 'لينكدإن', color: '#0A66C2', icon: <LinkedInIcon className="w-6 h-6" /> },
              { id: 'pinterest', name: 'بنترست', color: '#E60023', icon: <PinterestIcon className="w-6 h-6" /> },
            ].map((p) => (
              <div
                key={p.id}
                className="platform-card flex flex-col items-center gap-2 p-3 bg-slate-800/40 border border-slate-700/30 rounded-2xl cursor-default"
              >
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: p.color + '20', border: `1px solid ${p.color}30` }}
                >
                  <span style={{ color: p.id === 'snapchat' ? '#F5C400' : p.color }}>{p.icon}</span>
                </div>
                <span className="text-slate-400 text-xs text-center leading-tight">{p.name}</span>
              </div>
            ))}
          </div>
          <p className="text-center text-slate-500 text-sm mt-4">
            + ديلي موشن، ساوند كلاود، تامبلر، ميكسكلاود، بيلي بيلي، وأكثر من 40 منصة أخرى
          </p>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {[
            {
              icon: <SpeedIcon className="w-7 h-7 text-blue-400" />,
              title: 'تنزيل فائق السرعة',
              desc: 'خوارزميات متطورة تضمن أعلى سرعة تنزيل ممكنة مع أقل ضغط على الخادم',
              color: 'blue',
              emoji: '⚡',
            },
            {
              icon: <ShieldIcon className="w-7 h-7 text-green-400" />,
              title: 'آمن وخصوصيتك محفوظة',
              desc: 'لا نخزن أي بيانات خاصة بك. روابطك وملفاتك خاصة بك وحدك تماماً',
              color: 'green',
              emoji: '🔒',
            },
            {
              icon: <StarIcon className="w-7 h-7 text-yellow-400" />,
              title: 'جودة استثنائية',
              desc: 'نتيح تنزيل الفيديو بأعلى جودة متاحة تصل إلى 4K Ultra HD بدون فقدان',
              color: 'yellow',
              emoji: '✨',
            },
          ].map((f) => (
            <div
              key={f.title}
              className="bg-slate-800/40 border border-slate-700/30 rounded-2xl p-6 hover:border-blue-500/30 transition-all duration-300"
            >
              <div className={`w-14 h-14 bg-${f.color}-500/10 border border-${f.color}-500/20 rounded-2xl flex items-center justify-center mb-4`}>
                <span className="text-2xl">{f.emoji}</span>
              </div>
              <h4 className="text-white font-bold text-lg mb-2">{f.title}</h4>
              <p className="text-slate-400 text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>

        {/* How to Use */}
        <div className="bg-slate-800/40 border border-slate-700/30 rounded-3xl p-8 mb-12">
          <h3 className="text-white font-black text-2xl text-center mb-8">
            كيف تستخدم المنصة؟
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'انسخ الرابط', desc: 'انسخ رابط أي فيديو من أي منصة', emoji: '📋' },
              { step: '02', title: 'الصق الرابط', desc: 'الصق الرابط في مربع البحث أعلاه', emoji: '📌' },
              { step: '03', title: 'اختر الجودة', desc: 'حدد جودة الفيديو أو الصوت المناسبة', emoji: '⚙️' },
              { step: '04', title: 'نزّل الآن', desc: 'اضغط على زر التنزيل وانتهى الأمر!', emoji: '✅' },
            ].map((s, i) => (
              <div key={i} className="text-center relative">
                {i < 3 && (
                  <div className="hidden md:block absolute top-8 left-0 w-full">
                    <div className="h-px bg-gradient-to-r from-transparent via-blue-500/40 to-transparent" />
                  </div>
                )}
                <div className="relative inline-flex w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border border-blue-500/30 items-center justify-center mb-3 mx-auto">
                  <span className="text-2xl">{s.emoji}</span>
                  <div className="absolute -top-2 -right-2 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                    <span className="text-white text-xs font-bold">{i + 1}</span>
                  </div>
                </div>
                <h4 className="text-white font-bold mb-1">{s.title}</h4>
                <p className="text-slate-400 text-sm">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ */}
        <div className="mb-12">
          <h3 className="text-white font-black text-2xl text-center mb-8">
            أسئلة شائعة
          </h3>
          <div className="space-y-4">
            {[
              {
                q: 'ما هي المنصات التي تدعمها؟',
                a: 'تدعم منصة الغربي أكثر من 50 منصة تشمل يوتيوب، إنستقرام، فيسبوك، تيك توك، تويتر، سناب شات، ريديت، فيميو، تويتش، لينكد إن، بينتيريست، وكثير غيرها. حتى الروابط من مواقع غير معروفة يتم التعامل معها.',
              },
              {
                q: 'هل يمكنني تنزيل الصوت فقط؟',
                a: 'نعم! عند تحليل الرابط ستجد تبويب "صوت" يتيح لك تنزيل الصوت فقط بجودات متعددة تصل إلى 320 كيلوبت في الثانية.',
              },
              {
                q: 'هل الخدمة مجانية تماماً؟',
                a: 'نعم، منصة الغربي مجانية تماماً بدون أي رسوم أو اشتراكات. استمتع بتنزيل غير محدود بدون قيود.',
              },
              {
                q: 'هل بياناتي محفوظة؟',
                a: 'نحن لا نخزن أي بيانات خاصة بك. الروابط التي تدخلها لا تُحفظ على خوادمنا وخصوصيتك هي أولويتنا.',
              },
            ].map((item, i) => (
              <details key={i} className="group bg-slate-800/40 border border-slate-700/30 rounded-2xl overflow-hidden">
                <summary className="flex items-center justify-between p-5 cursor-pointer text-white font-semibold hover:text-blue-300 transition-colors list-none">
                  <span>{item.q}</span>
                  <span className="text-slate-400 group-open:rotate-180 transition-transform duration-200">▼</span>
                </summary>
                <p className="px-5 pb-5 text-slate-400 leading-relaxed text-sm border-t border-slate-700/30 pt-4">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/60 bg-slate-900/40 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center">
                <DownloadIcon className="w-4 h-4 text-white" />
              </div>
              <span className="text-white font-bold">منصة الغربي</span>
            </div>
            <p className="text-slate-500 text-sm text-center">
              © 2025 منصة الغربي لتنزيل الفيديوهات — جميع الحقوق محفوظة
            </p>
            <div className="flex items-center gap-4 text-slate-400 text-sm">
              <span>🔒 آمن 100%</span>
              <span>⚡ سريع</span>
              <span>🆓 مجاني</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
