// Međukadrovi Appleovim VTFrameProcessorom (macOS 15.4+). swiftc -O 3d/medukadrovi.swift -o 3d/out/medukadrovi
// medukadrovi popis.txt : redci "indeks putanja" → stdout BGRA za svaki indeks; rupe popunjava izračunom
import Foundation; import VideoToolbox; import CoreImage; import CoreVideo
let rows = try! String(contentsOfFile: CommandLine.arguments[1], encoding: .utf8).split(separator: "\n").map { $0.split(separator: " ", maxSplits: 1) }, idx = rows.map { Int($0[0])! }, list = rows.map { String($0[1]) }
let ci = CIContext(options: [.workingColorSpace: NSNull(), .outputColorSpace: NSNull()])
func load(_ p: String) -> CIImage { CIImage(contentsOf: URL(fileURLWithPath: p), options: [.colorSpace: NSNull()])! }
let w = Int(load(list[0]).extent.width), h = Int(load(list[0]).extent.height)
guard let cfg = VTFrameRateConversionConfiguration(frameWidth: w, frameHeight: h, usePrecomputedFlow: false, qualityPrioritization: .quality, revision: .revision1) else { fatalError("konfiguracija") }
let fmt = cfg.frameSupportedPixelFormats.first!
FileHandle.standardError.write("\(w)x\(h) format \(fmt)\n".data(using: .utf8)!)
func buf(_ f: OSType, _ extra: [String: Any]) -> CVPixelBuffer { var b: CVPixelBuffer?; var a = extra; a[kCVPixelBufferIOSurfacePropertiesKey as String] = [String: Any](); a[kCVPixelBufferMetalCompatibilityKey as String] = true; CVPixelBufferCreate(nil, w, h, f, a as CFDictionary, &b); return b! }
let bgra = buf(kCVPixelFormatType_32BGRA, [:]), out = FileHandle.standardOutput
func emit(_ i: CIImage) { ci.render(i, to: bgra, bounds: CGRect(x: 0, y: 0, width: w, height: h), colorSpace: nil); CVPixelBufferLockBaseAddress(bgra, .readOnly); let r = CVPixelBufferGetBytesPerRow(bgra), p = CVPixelBufferGetBaseAddress(bgra)!; var d = Data(capacity: w * h * 4); for y in 0..<h { d.append(Data(bytes: p + y * r, count: w * 4)) }; CVPixelBufferUnlockBaseAddress(bgra, .readOnly); out.write(d) }
let proc = VTFrameProcessor(); try proc.startSession(configuration: cfg)
func src(_ i: CIImage) -> CVPixelBuffer { let b = buf(OSType(truncating: fmt as NSNumber), cfg.sourcePixelBufferAttributes); ci.render(i, to: b, bounds: CGRect(x: 0, y: 0, width: w, height: h), colorSpace: nil); return b }
var a = load(list[0]), ab = src(a), stale = true; emit(a)
for k in 1..<list.count { try autoreleasepool {
  let c = load(list[k]), n = idx[k] - idx[k - 1]; if n == 1 { emit(c); a = c; stale = true; return }
  if stale { ab = src(a) }; let cb = src(c), T = { (x: Double) in CMTime(value: Int64((Double(k) + x) * 6000), timescale: 6000) }
  let ph = (1..<n).map { Float($0) / Float(n) }, dst = ph.map { _ in buf(OSType(truncating: fmt as NSNumber), cfg.destinationPixelBufferAttributes) }
  let P = VTFrameRateConversionParameters(sourceFrame: VTFrameProcessorFrame(buffer: ab, presentationTimeStamp: T(0))!, nextFrame: VTFrameProcessorFrame(buffer: cb, presentationTimeStamp: T(1))!, opticalFlow: nil, interpolationPhase: ph, submissionMode: stale ? .random : .sequential, destinationFrames: zip(ph, dst).map { VTFrameProcessorFrame(buffer: $1, presentationTimeStamp: T(Double($0)))! })!
  let s = DispatchSemaphore(value: 0); var err: Error?
  proc.process(parameters: P) { _, e in err = e; s.signal() }
  s.wait(); if let e = err { fatalError("\(k): \(e)") }
  for d in dst { emit(CIImage(cvPixelBuffer: d, options: [.colorSpace: NSNull()])) }
  emit(c); a = c; ab = cb; stale = false } }
proc.endSession()
