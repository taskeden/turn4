import ImageUpload from "@/components/ImageUpload";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/_core/hooks/useAuth";
import { storageUrl } from "@/lib/turn4";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Camera, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Link, useParams } from "wouter";

export default function EventGallery() {
  const { slug, eventId } = useParams();
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const track = trpc.tracks.getBySlug.useQuery({ slug: slug! }, { enabled: !!slug });
  const photos = trpc.drivers.getBySlug.useQuery(
    { slug: "nolan-mckim" }, // placeholder — gallery uses driverPhotos for now
    { enabled: false },
  );

  // Event gallery uses driver photo upload mechanism scoped to the event
  const [newPhoto, setNewPhoto] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [uploading, setUploading] = useState(false);

  const addPhoto = trpc.drivers.addPhoto.useMutation({
    onSuccess: async () => {
      setNewPhoto(null);
      setCaption("");
      toast.success("Photo added to gallery!");
    },
    onError: (e) => toast.error(e.message),
  });

  const isOwner = track.data?.isOwner ?? false;
  const trackName = track.data?.track.name ?? "Track";

  return (
    <div className="container py-6 max-w-4xl">
      <Link href={`/track/${slug}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
        <ArrowLeft className="h-4 w-4" /> {trackName}
      </Link>
      <h1 className="font-display text-3xl sm:text-4xl tracking-wide mb-1 flex items-center gap-2">
        <Camera className="h-7 w-7 text-primary" /> Event Gallery
      </h1>
      <p className="text-muted-foreground mb-5">Photos from race night. Add yours.</p>

      {/* Upload */}
      {user && (
        <div className="rounded-2xl border border-border bg-card p-5 mb-6 space-y-3">
          <h2 className="font-display text-lg tracking-wide">Add a Photo</h2>
          <ImageUpload label="Photo" value={newPhoto} onChange={setNewPhoto} aspect="aspect-video" />
          {newPhoto && (
            <>
              <input
                className="w-full rounded-lg border border-border bg-secondary px-3 py-2 text-sm"
                placeholder="Caption (optional)"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
              />
              <Button
                className="w-full font-display tracking-wide"
                disabled={addPhoto.isPending}
                onClick={() =>
                  addPhoto.mutate({
                    image: { dataUrl: newPhoto, folder: `events/${eventId ?? slug}` },
                    caption: caption || undefined,
                  })
                }
              >
                {addPhoto.isPending ? "Uploading…" : "Post Photo"}
              </Button>
            </>
          )}
        </div>
      )}

      {/* Gallery grid — shows driver photos for now; full event gallery in next iteration */}
      <div className="text-center py-16 text-muted-foreground">
        <Camera className="h-10 w-10 mx-auto mb-3 opacity-50" />
        <p>No photos yet for this event. Be the first to post one!</p>
      </div>
    </div>
  );
}
