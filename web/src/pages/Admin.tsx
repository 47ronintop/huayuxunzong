import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Upload, Trash2, Plus, LogOut, Save, Search, Loader2 } from 'lucide-react';
import { eraFromYear, ERAS } from '@/data/scenes';

const AUTH_KEY = 'hx_admin_auth';

interface SceneRow {
  id: string;
  title: string;
  description: string;
  image_url: string;
  panorama_url: string | null;
  lng: number;
  lat: number;
  location_name: string;
  year: number;
  era: string;
  sort_order: number;
}

const EMPTY: SceneRow = {
  id: '', title: '', description: '', image_url: '', panorama_url: null,
  lng: 116, lat: 39, location_name: '', year: 1000, era: 'ancient',
  sort_order: 0,
};

const CURRENT_YEAR = new Date().getFullYear();

/** 从 Supabase Storage 公开 URL 中提取文件路径 */
function extractStoragePath(publicUrl: string): string | null {
  try {
    const url = new URL(publicUrl);
    const match = url.pathname.match(/\/object\/public\/scene-assets\/(.+)/);
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

/** 删除 Storage 中的文件（静默失败，只打日志） */
async function deleteStorageFile(publicUrl: string | null | undefined) {
  if (!publicUrl) return;
  const path = extractStoragePath(publicUrl);
  if (!path) return;
  const { error } = await supabase.storage.from('scene-assets').remove([path]);
  if (error) console.error('删除存储文件失败:', path, error.message);
}

export default function Admin() {
  const [authed, setAuthed] = useState(() => sessionStorage.getItem(AUTH_KEY) === '1');
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [scenes, setScenes] = useState<SceneRow[]>([]);
  const [editing, setEditing] = useState<SceneRow | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  // 记录编辑打开时的原始图片 URL，保存后用新值对比，决定是否删除旧文件
  const [originalUrls, setOriginalUrls] = useState<{ image_url: string; panorama_url: string | null } | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => { document.title = '后台管理 · 华舆寻踪'; }, []);
  useEffect(() => { if (authed) refresh(); }, [authed]);

  async function refresh() {
    const { data, error } = await supabase.from('scenes').select('*').order('sort_order');
    if (error) toast.error(error.message);
    else setScenes((data ?? []) as SceneRow[]);
  }

  async function login(e: React.FormEvent) {
    e.preventDefault();
    const { data, error } = await supabase
      .from('admin_credentials')
      .select('id')
      .eq('username', u)
      .eq('password', p)
      .maybeSingle();
    if (error) { toast.error(error.message); return; }
    if (data) {
      sessionStorage.setItem(AUTH_KEY, '1');
      setAuthed(true);
    } else {
      toast.error('账号或密码错误');
    }
  }
  function logout() { sessionStorage.removeItem(AUTH_KEY); setAuthed(false); }

  async function upload(file: File) {
    const ext = file.name.split('.').pop() || 'jpg';
    const path = `scenes/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from('scene-assets').upload(path, file, { upsert: false });
    if (error) { toast.error(error.message); return null; }
    const { data } = supabase.storage.from('scene-assets').getPublicUrl(path);
    return data.publicUrl;
  }

  async function save() {
    if (!editing) return;
    if (!editing.id || !editing.title || !editing.image_url) {
      toast.error('ID、标题、场景图必填'); return;
    }
    const y = editing.year;
    if (!Number.isInteger(y)) { toast.error('年份必须是整数（公元前用负数，如 -210）'); return; }
    if (y === 0) { toast.error('年份不能为 0（公元前 1 年用 -1，公元 1 年用 1）'); return; }
    if (y < -3000 || y > CURRENT_YEAR) { toast.error(`年份必须在 -3000 至 ${CURRENT_YEAR} 之间`); return; }
    setLoading(true);

    const { error } = await supabase.from('scenes').upsert({ ...editing, era: eraFromYear(y) });

    if (error) {
      setLoading(false);
      toast.error(error.message);
      return;
    }

    // 保存成功后，删除被替换的旧图片（仅在编辑已有场景时）
    if (originalUrls) {
      if (editing.image_url !== originalUrls.image_url) {
        await deleteStorageFile(originalUrls.image_url);
        await deleteStorageFile(originalUrls.panorama_url);
      }
    }

    setLoading(false);
    toast.success('已保存');
    setEditing(null);
    setOriginalUrls(null);
    refresh();
  }

  async function remove(id: string) {
    if (!confirm(`确定删除场景 "${id}"？此操作不可恢复。`)) return;

    const scene = scenes.find(s => s.id === id);

    const { error } = await supabase.from('scenes').delete().eq('id', id);
    if (error) { toast.error(error.message); return; }

    if (scene) {
      await deleteStorageFile(scene.image_url);
      await deleteStorageFile(scene.panorama_url);
    }

    toast.success('已删除');
    refresh();
  }

  function openEdit(scene: SceneRow) {
    setEditing({ ...scene });
    setOriginalUrls({ image_url: scene.image_url, panorama_url: scene.panorama_url });
  }

  function openNew() {
    setEditing({ ...EMPTY, sort_order: scenes.length + 1 });
    setOriginalUrls(null);
  }

  function closeEdit() {
    setEditing(null);
    setOriginalUrls(null);
  }

  const filteredScenes = scenes.filter(s => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      s.id.toLowerCase().includes(q) ||
      s.title.toLowerCase().includes(q) ||
      s.location_name.toLowerCase().includes(q) ||
      String(s.year).includes(q)
    );
  });

  if (!authed) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <form onSubmit={login} className="paper-card p-8 w-full max-w-sm space-y-4">
          <h1 className="text-2xl font-bold ink-text text-center">后台登录</h1>
          <div className="space-y-2">
            <Label>账号</Label>
            <Input value={u} onChange={e => setU(e.target.value)} autoFocus />
          </div>
          <div className="space-y-2">
            <Label>密码</Label>
            <Input type="password" value={p} onChange={e => setP(e.target.value)} />
          </div>
          <Button type="submit" className="w-full seal-btn">登录</Button>
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen p-6 max-w-6xl mx-auto space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-3xl font-bold ink-text">场景管理</h1>
        <div className="flex gap-2">
          <Button onClick={openNew}>
            <Plus className="w-4 h-4 mr-1" />新增
          </Button>
          <Button variant="outline" onClick={logout}>
            <LogOut className="w-4 h-4 mr-1" />退出
          </Button>
        </div>
      </header>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          className="pl-9"
          placeholder="搜索 ID、标题、地点、年份..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="paper-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr className="text-left">
              <th className="p-3">排序</th>
              <th className="p-3">ID</th>
              <th className="p-3">标题</th>
              <th className="p-3">地点</th>
              <th className="p-3">年份</th>
              <th className="p-3">全景</th>
              <th className="p-3 text-right">操作</th>
            </tr>
          </thead>
          <tbody>
            {filteredScenes.map(s => (
              <tr key={s.id} className="border-t border-border hover:bg-muted/30">
                <td className="p-3">{s.sort_order}</td>
                <td className="p-3 font-mono text-xs">{s.id}</td>
                <td className="p-3">{s.title}</td>
                <td className="p-3">{s.location_name}</td>
                <td className="p-3">{s.year}</td>
                <td className="p-3">{s.panorama_url ? '✓' : '—'}</td>
                <td className="p-3 text-right space-x-2">
                  <Button size="sm" variant="outline" onClick={() => openEdit(s)}>编辑</Button>
                  <Button size="sm" variant="destructive" onClick={() => remove(s.id)}>
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </td>
              </tr>
            ))}
            {filteredScenes.length === 0 && (
              <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">
                {searchQuery ? '未找到匹配的场景' : '暂无场景'}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur z-50 flex items-center justify-center p-4">
          <div className="paper-card p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto space-y-4">
            <h2 className="text-xl font-bold ink-text">
              {originalUrls ? '编辑场景' : '新增场景'}
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <Field label="ID (英文唯一)"><Input value={editing.id} onChange={e => setEditing({ ...editing, id: e.target.value })} disabled={!!originalUrls} /></Field>
              <Field label="排序"><Input type="number" value={editing.sort_order} onChange={e => setEditing({ ...editing, sort_order: +e.target.value })} /></Field>
              <Field label="标题" full><Input value={editing.title} onChange={e => setEditing({ ...editing, title: e.target.value })} /></Field>
              <Field label="描述" full><Textarea rows={2} value={editing.description} onChange={e => setEditing({ ...editing, description: e.target.value })} /></Field>
              <Field label="地点名"><Input value={editing.location_name} onChange={e => setEditing({ ...editing, location_name: e.target.value })} /></Field>
              <Field label={`年份 (-3000 ~ ${CURRENT_YEAR}，公元前用负数，无 0 年)`}>
                <Input type="number" step="1" min={-3000} max={CURRENT_YEAR} value={editing.year}
                  onChange={e => {
                    const y = parseInt(e.target.value, 10);
                    setEditing({ ...editing, year: Number.isNaN(y) ? 0 : y, era: eraFromYear(Number.isNaN(y) ? 0 : y) });
                  }}
                />
              </Field>
              <Field label="经度 (lng)"><Input type="number" step="0.001" value={editing.lng} onChange={e => setEditing({ ...editing, lng: +e.target.value })} /></Field>
              <Field label="纬度 (lat)"><Input type="number" step="0.001" value={editing.lat} onChange={e => setEditing({ ...editing, lat: +e.target.value })} /></Field>
              <Field label="时代 (根据年份自动判定)">
                <Input value={`${ERAS[eraFromYear(editing.year)].label} (${ERAS[eraFromYear(editing.year)].range})`} disabled />
              </Field>

              {/* 全景图：只显示预览和上传按钮，URL 自动处理 */}
              <Field label="全景图 (360°)" full>
                {editing.image_url ? (
                  <img
                    src={editing.image_url}
                    alt="全景预览"
                    className="mb-2 h-48 rounded object-cover w-full"
                    onError={e => { (e.target as HTMLImageElement).style.opacity = '0.4'; }}
                  />
                ) : (
                  <div className="mb-2 h-48 rounded border-2 border-dashed border-border flex items-center justify-center text-muted-foreground text-sm">
                    暂无图片，请上传
                  </div>
                )}
                <label className="inline-flex items-center justify-center gap-1.5 px-4 py-2 w-full border border-input rounded-md cursor-pointer hover:bg-accent text-sm font-medium">
                  {uploadingImage ? (
                    <><Loader2 className="w-4 h-4 animate-spin" />上传中...</>
                  ) : (
                    <><Upload className="w-4 h-4" />{editing.image_url ? '更换图片' : '上传图片'}</>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingImage}
                    onChange={async e => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setUploadingImage(true);
                      const url = await upload(f);
                      setUploadingImage(false);
                      if (url) {
                        setEditing({ ...editing, image_url: url, panorama_url: url });
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
              </Field>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button variant="outline" onClick={closeEdit}>取消</Button>
              <Button onClick={save} disabled={loading} className="seal-btn">
                {loading ? (
                  <><Loader2 className="w-4 h-4 mr-1 animate-spin" />保存中...</>
                ) : (
                  <><Save className="w-4 h-4 mr-1" />保存</>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function Field({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div className={`space-y-1.5 ${full ? 'col-span-2' : ''}`}>
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}