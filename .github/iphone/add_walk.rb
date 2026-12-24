# Adds the walk-through to a copy of the Xcode project on the cloud Mac. The project we ship stays as it is.
require 'xcodeproj'

project = Xcodeproj::Project.open('ios/App/App.xcodeproj')
app = project.targets.find { |t| t.name == 'App' }
# The oldest iOS that can install the app knows no widget like ours, so the walk leaves the widget out there (iphone/only-old…).
old = ENV['GITHUB_REF_NAME'].to_s.include?('only-old')
walk = project.new_target(:ui_test_bundle, 'Walk', :ios, old ? '16.4' : '17.0')
walk.add_dependency(app)
group = project.main_group.new_group('Walk')
# The widget's own drawing code too, so its pictures can be made in every size at once.
code = ['.github/iphone/Walk.swift', '.github/iphone/WalkMore.swift', '.github/iphone/WalkSiri.swift', '.github/iphone/WalkGoals.swift', '.github/iphone/WalkFrench.swift']
code += ['.github/iphone/WalkWidget.swift', 'ios/App/Widget/WidgetPlan.swift', 'ios/App/Widget/WidgetFaces.swift'] unless old
walk.add_file_references(code.map { |file| group.new_file(File.expand_path(file)) })
Dir['ios/App/Widget/Fonts/*.ttf'].each { |font| walk.resources_build_phase.add_file_reference(group.new_file(File.expand_path(font))) }
walk.build_configurations.each do |c|
  c.build_settings.merge!(
    'TEST_TARGET_NAME' => 'App',
    'PRODUCT_NAME' => 'Walk',
    'PRODUCT_BUNDLE_IDENTIFIER' => 'com.pitchside.app.walk',
    'GENERATE_INFOPLIST_FILE' => 'YES',
    'SWIFT_VERSION' => '5.0',
    'TARGETED_DEVICE_FAMILY' => '1,2'
  )
end
project.save
scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(app)
scheme.add_test_target(walk)
scheme.set_launch_target(app)
scheme.save_as(project.path, 'Walk')
