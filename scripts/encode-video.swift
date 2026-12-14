// Re-encodes a video to silent, web-optimised H.264 using macOS AVFoundation (no ffmpeg needed).
// Usage: swift scripts/encode-video.swift in.mp4 out.mp4 width height bitrate
import AVFoundation
let a = CommandLine.arguments
let asset = AVURLAsset(url: URL(fileURLWithPath: a[1])), out = URL(fileURLWithPath: a[2])
let w = Int(a[3])!, h = Int(a[4])!, rate = Int(a[5])!
try? FileManager.default.removeItem(at: out)
let track = asset.tracks(withMediaType: .video)[0]
let reader = try! AVAssetReader(asset: asset)
let ro = AVAssetReaderTrackOutput(track: track, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange])
reader.add(ro)
let writer = try! AVAssetWriter(outputURL: out, fileType: .mp4)
writer.shouldOptimizeForNetworkUse = true
let wi = AVAssetWriterInput(mediaType: .video, outputSettings: [
  AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: w, AVVideoHeightKey: h,
  AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: rate, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel, AVVideoMaxKeyFrameIntervalKey: 60]])
writer.add(wi)
reader.startReading(); writer.startWriting(); writer.startSession(atSourceTime: .zero)
let done = DispatchSemaphore(value: 0)
wi.requestMediaDataWhenReady(on: DispatchQueue(label: "enc")) {
  while wi.isReadyForMoreMediaData {
    if let s = ro.copyNextSampleBuffer() { wi.append(s) } else { wi.markAsFinished(); writer.finishWriting { done.signal() }; return }
  }
}
done.wait()
precondition(writer.status == .completed, String(describing: writer.error))
