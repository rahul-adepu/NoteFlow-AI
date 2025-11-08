"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AIButton } from "@/components/ai-button";
import { ArrowLeft, Save, Trash2 } from "lucide-react";
import Link from "next/link";

const noteSchema = z.object({
  title: z.string().min(1, "Title is required").max(500, "Title is too long"),
  content: z.string().min(1, "Content is required"),
  tags: z.string().optional(),
});

type NoteForm = z.infer<typeof noteSchema>;

export default function EditNotePage() {
  const router = useRouter();
  const params = useParams();
  const noteId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<NoteForm>({
    resolver: zodResolver(noteSchema),
  });

  const title = watch("title");
  const content = watch("content");

  useEffect(() => {
    fetchNote();
  }, [noteId]);

  const fetchNote = async () => {
    try {
      const response = await fetch(`/api/notes/${noteId}`);
      if (response.ok) {
        const data = await response.json();
        setValue("title", data.note.title);
        setValue("content", data.note.content);
        setValue("tags", data.note.tags?.join(", ") || "");
      } else {
        setError("Note not found");
      }
    } catch (err) {
      setError("Failed to load note");
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: NoteForm) => {
    setError("");
    setSaving(true);

    try {
      const tags = data.tags
        ? data.tags.split(",").map((tag) => tag.trim()).filter((tag) => tag.length > 0)
        : [];

      const response = await fetch(`/api/notes/${noteId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: data.title,
          content: data.content,
          tags,
        }),
      });

      if (response.ok) {
        router.push("/dashboard");
      } else {
        const result = await response.json();
        setError(result.error || "Failed to update note");
      }
    } catch (err) {
      setError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this note? This action cannot be undone.")) {
      return;
    }

    try {
      const response = await fetch(`/api/notes/${noteId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        router.push("/dashboard");
      } else {
        alert("Failed to delete note");
      }
    } catch (err) {
      alert("Failed to delete note");
    }
  };

  const handleAISummary = (result: string | string[]) => {
    if (typeof result === "string") {
      alert(`Summary:\n\n${result}`);
    }
  };

  const handleAIImprove = (result: string | string[]) => {
    if (typeof result === "string") {
      setValue("content", result);
    }
  };

  const handleAITags = (result: string | string[]) => {
    if (Array.isArray(result)) {
      setValue("tags", result.join(", "));
    } else if (typeof result === "string") {
      setValue("tags", result);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <p className="text-muted-foreground">Loading note...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-6">
        <Button variant="ghost" asChild>
          <Link href="/dashboard">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Notes
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Edit Note</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {error && (
              <div className="p-3 text-sm text-destructive bg-destructive/10 rounded-md">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="title" className="text-sm font-medium">
                Title
              </label>
              <Input
                id="title"
                placeholder="Enter note title..."
                {...register("title")}
              />
              {errors.title && (
                <p className="text-sm text-destructive">{errors.title.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="content" className="text-sm font-medium">
                  Content
                </label>
                <div className="flex gap-2">
                  <AIButton
                    type="summary"
                    content={content || ""}
                    title={title}
                    onResult={handleAISummary}
                  />
                  <AIButton
                    type="improve"
                    content={content || ""}
                    title={title}
                    onResult={handleAIImprove}
                  />
                </div>
              </div>
              <Textarea
                id="content"
                placeholder="Write your note here..."
                rows={15}
                {...register("content")}
                className="font-mono text-sm"
              />
              {errors.content && (
                <p className="text-sm text-destructive">{errors.content.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="tags" className="text-sm font-medium">
                  Tags (comma-separated)
                </label>
                <AIButton
                  type="tags"
                  content={content || ""}
                  title={title}
                  onResult={handleAITags}
                />
              </div>
              <Input
                id="tags"
                placeholder="tag1, tag2, tag3"
                {...register("tags")}
              />
              {errors.tags && (
                <p className="text-sm text-destructive">{errors.tags.message}</p>
              )}
            </div>

            <div className="flex justify-between">
              <Button
                type="button"
                variant="destructive"
                onClick={handleDelete}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
              <div className="flex gap-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push("/dashboard")}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  <Save className="h-4 w-4 mr-2" />
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

